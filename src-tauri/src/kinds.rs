use std::path::Path;

pub const MAX_PREVIEW: u64 = 50 * 1024 * 1024;

pub fn extension(path: &Path) -> String {
    path.extension()
        .and_then(|s| s.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase()
}

// The same allowlist drives card selection and the media handler.
pub fn media_type(ext: &str) -> Option<&'static str> {
    Some(match ext {
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        "avif" => "image/avif",
        "pdf" => "application/pdf",
        "mp4" | "m4v" => "video/mp4",
        "mov" => "video/quicktime",
        "webm" => "video/webm",
        "mkv" => "video/x-matroska",
        "ogv" => "video/ogg",
        "mp3" => "audio/mpeg",
        "wav" => "audio/wav",
        "ogg" | "oga" => "audio/ogg",
        "m4a" => "audio/mp4",
        "flac" => "audio/flac",
        "aac" => "audio/aac",
        "weba" => "audio/webm",
        _ => return None,
    })
}

pub fn classify(ext: &str, directory: bool) -> &'static str {
    if directory {
        return "folder";
    }
    if let Some(mime) = media_type(ext) {
        return match mime.split_once('/') {
            Some(("image", _)) => "image",
            Some(("audio", _)) => "audio",
            Some(("video", _)) => "video",
            _ => "pdf",
        };
    }
    match ext {
        "exe" | "dll" | "bat" | "cmd" | "ps1" | "psm1" | "psd1" | "msi" | "msix" | "msu"
        | "scr" | "lnk" | "com" | "pif" | "jar" | "vbs" | "vbe" | "wsf" | "wsh" | "hta" | "reg"
        | "cpl" | "sys" | "appx" | "gadget" | "inf" | "url" | "scf" | "jse" | "msc" | "msp"
        | "appref-ms" | "application" | "appxbundle" | "msixbundle" | "library-ms"
        | "search-ms" => "blocked",
        "txt" | "md" | "markdown" | "log" | "csv" | "json" | "xml" | "yml" | "yaml" | "toml"
        | "ini" | "cfg" | "conf" | "env" | "gitignore" | "editorconfig" | "js" | "mjs" | "cjs"
        | "ts" | "tsx" | "jsx" | "py" | "rb" | "go" | "rs" | "java" | "kt" | "c" | "h" | "cpp"
        | "hpp" | "cc" | "cs" | "php" | "swift" | "lua" | "sql" | "html" | "htm" | "css"
        | "scss" | "less" | "sh" | "bash" => "text",
        _ => "generic",
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn kinds_and_extensions() {
        for (name, kind) in [
            ("Photo.JPG", "image"),
            ("a.b.TS", "text"),
            ("a.pdf", "pdf"),
            ("b.mp4", "video"),
            ("c.mp3", "audio"),
            ("a.zip", "generic"),
            ("README", "generic"),
            (".gitignore", "generic"),
        ] {
            assert_eq!(classify(&extension(Path::new(name)), false), kind);
        }
        assert_eq!(classify("pdf", true), "folder");
    }

    #[test]
    fn executables_and_text_are_never_media() {
        for ext in ["EXE", "bat", "ps1", "lnk", "dll", "url", "msi", "cmd"] {
            let ext = ext.to_ascii_lowercase();
            assert_eq!(classify(&ext, false), "blocked");
            assert!(media_type(&ext).is_none());
        }
        assert!(media_type("txt").is_none());
    }
}
