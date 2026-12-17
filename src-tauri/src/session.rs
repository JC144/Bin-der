use crate::kinds::{classify, extension, MAX_PREVIEW};
use serde::Serialize;
use std::{
    collections::HashMap,
    fs::{self, File, Metadata},
    io::{self, Read},
    os::windows::fs::MetadataExt,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicU64, Ordering},
        RwLock,
    },
    time::{Duration, Instant, UNIX_EPOCH},
};

const REPARSE_POINT: u32 = 0x400;
const TEXT_LIMIT: u64 = 64 * 1024;

#[derive(Default)]
pub struct Session {
    next_id: AtomicU64,
    items: RwLock<HashMap<String, Item>>,
}

#[derive(Clone)]
pub struct Item {
    pub path: PathBuf,
    pub kind: &'static str,
    pub size: u64,
    created: u64,
    modified: u64,
}

#[derive(Serialize)]
pub struct Folder {
    root: String,
    pub entries: Vec<Entry>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub id: String,
    pub name: String,
    is_dir: bool,
    size: u64,
    mtime_ms: u128,
    ext: String,
    kind: &'static str,
}

fn regular(md: &Metadata) -> bool {
    md.file_attributes() & REPARSE_POINT == 0 && (md.is_dir() || md.is_file())
}

impl Session {
    pub fn load(&self, root: &Path) -> io::Result<Folder> {
        let root = dunce::canonicalize(root)?;
        let mut entries = Vec::new();
        let mut items = HashMap::new();
        for entry in fs::read_dir(&root)?.flatten() {
            let Ok(md) = entry.metadata() else { continue };
            if !regular(&md) {
                continue;
            }
            let path = entry.path();
            let name = entry.file_name().to_string_lossy().into_owned();
            let is_dir = md.is_dir();
            let size = if is_dir { 0 } else { md.len() };
            let ext = if is_dir {
                String::new()
            } else {
                extension(&path)
            };
            let kind = classify(&ext, is_dir);
            let id = self.next_id.fetch_add(1, Ordering::Relaxed).to_string();
            let mtime_ms = md
                .modified()
                .ok()
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .unwrap_or_default()
                .as_millis();
            items.insert(
                id.clone(),
                Item {
                    path,
                    kind,
                    size,
                    created: md.creation_time(),
                    modified: md.last_write_time(),
                },
            );
            entries.push(Entry {
                id,
                name,
                is_dir,
                size,
                mtime_ms,
                ext,
                kind,
            });
        }
        *self.items.write().unwrap() = items;
        Ok(Folder {
            root: root.to_string_lossy().into_owned(),
            entries,
        })
    }

    // Only the native picker can grant access. Never join a frontend string to a path.
    pub fn resolve(&self, id: &str) -> io::Result<Item> {
        let item = self
            .items
            .read()
            .unwrap()
            .get(id)
            .cloned()
            .ok_or_else(|| io::Error::other("This item is no longer in the current sweep."))?;
        let md = fs::symlink_metadata(&item.path)?;
        if !regular(&md)
            || md.is_dir() != (item.kind == "folder")
            || md.creation_time() != item.created
            || (md.is_file() && (md.len() != item.size || md.last_write_time() != item.modified))
            || dunce::canonicalize(&item.path)? != item.path
        {
            return Err(io::Error::other(
                "This item changed. Choose the folder again to review it.",
            ));
        }
        Ok(item)
    }

    pub fn forget(&self, id: &str) {
        self.items.write().unwrap().remove(id);
    }

    pub fn stats(&self, id: String) -> io::Result<FolderStats> {
        let item = self.resolve(&id)?;
        if item.kind != "folder" {
            return Err(io::Error::other("Expected a folder."));
        }
        let mut result = FolderStats {
            id,
            ..Default::default()
        };
        let start = Instant::now();
        let mut dirs = vec![item.path];
        // Iterative walk to avoid recursion on deep trees. Stop on session change.
        'walk: while let Some(dir) = dirs.pop() {
            if start.elapsed() >= Duration::from_secs(10)
                || !self.items.read().unwrap().contains_key(&result.id)
            {
                result.partial = true;
                break;
            }
            if !fs::symlink_metadata(&dir).is_ok_and(|m| regular(&m) && m.is_dir()) {
                result.partial = true;
                continue;
            }
            let Ok(children) = fs::read_dir(dir) else {
                result.partial = true;
                continue;
            };
            for child in children {
                if start.elapsed() >= Duration::from_secs(10) {
                    result.partial = true;
                    break 'walk;
                }
                let Ok(child) = child else {
                    result.partial = true;
                    continue;
                };
                let Ok(md) = child.metadata() else {
                    result.partial = true;
                    continue;
                };
                if !regular(&md) {
                    continue;
                }
                if md.is_dir() {
                    result.dirs += 1;
                    dirs.push(child.path());
                } else {
                    result.files += 1;
                    result.bytes += md.len();
                }
            }
        }
        Ok(result)
    }

    pub fn text(&self, id: &str) -> io::Result<TextHead> {
        let item = self.resolve(id)?;
        if item.kind != "text" || item.size > MAX_PREVIEW {
            return Err(io::Error::other("Text preview unavailable."));
        }
        let mut buf = Vec::new();
        File::open(item.path)?
            .take(TEXT_LIMIT)
            .read_to_end(&mut buf)?;
        let is_binary = buf[..buf.len().min(8192)].contains(&0);
        Ok(TextHead {
            is_binary,
            text: if is_binary {
                String::new()
            } else {
                String::from_utf8_lossy(&buf).into_owned()
            },
            total_bytes: item.size,
            truncated: item.size > TEXT_LIMIT,
        })
    }
}

#[derive(Default, Serialize)]
pub struct FolderStats {
    id: String,
    bytes: u64,
    files: usize,
    dirs: usize,
    partial: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TextHead {
    text: String,
    truncated: bool,
    total_bytes: u64,
    is_binary: bool,
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn only_current_unchanged_children_are_accessible() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("notes #1.txt");
        fs::write(&path, "ok").unwrap();
        let session = Session::default();
        let first = &session.load(dir.path()).unwrap().entries[0].id;
        assert_eq!(session.text(first).unwrap().text, "ok");
        for bad in [
            "..",
            ".",
            "",
            "C:/Windows",
            dir.path().to_str().unwrap(),
            path.to_str().unwrap(),
        ] {
            assert!(session.resolve(bad).is_err());
        }
        let second = &session.load(dir.path()).unwrap().entries[0].id;
        assert!(session.resolve(first).is_err());
        fs::write(path, "changed").unwrap();
        assert!(session.resolve(second).is_err());
    }

    #[test]
    fn counts_nested_files_and_limits_text() {
        let dir = tempdir().unwrap();
        fs::create_dir_all(dir.path().join("x/sub")).unwrap();
        fs::write(dir.path().join("x/sub/a"), "test").unwrap();
        fs::write(dir.path().join("x/b"), "hi").unwrap();
        fs::write(dir.path().join("a.log"), vec![b'a'; 70000]).unwrap();
        fs::write(dir.path().join("b.txt"), [0, 1]).unwrap();
        fs::write(dir.path().join("c.exe"), "text").unwrap();
        let session = Session::default();
        let folder = session.load(dir.path()).unwrap();
        let id = |name| {
            folder
                .entries
                .iter()
                .find(|e| e.name == name)
                .unwrap()
                .id
                .clone()
        };
        let st = session.stats(id("x")).unwrap();
        assert_eq!((st.files, st.dirs, st.bytes, st.partial), (2, 1, 6, false));
        let text = session.text(&id("a.log")).unwrap();
        assert!(text.truncated);
        assert_eq!(text.text.len(), 65536);
        assert!(session.text(&id("b.txt")).unwrap().is_binary);
        assert!(session.text(&id("c.exe")).is_err());
    }
}
