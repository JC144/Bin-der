#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod kinds;
mod media;
mod session;
mod shell;

use serde::Serialize;
use session::{Folder, FolderStats, Session, TextHead};
use std::{io, path::PathBuf};
use tauri::{webview::NewWindowResponse, AppHandle, Manager, WebviewWindow, WebviewWindowBuilder};

async fn background<T: Send + 'static>(
    app: AppHandle,
    work: impl FnOnce(&Session) -> io::Result<T> + Send + 'static,
) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(move || work(&app.state::<Session>()))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())
}

fn test_folder() -> Option<PathBuf> {
    #[cfg(debug_assertions)]
    if std::env::var_os("BINDER_DRY_RUN").is_some() {
        return std::env::var_os("BINDER_TEST_FOLDER").map(PathBuf::from);
    }
    None
}

#[tauri::command]
async fn pick_folder(app: AppHandle, window: WebviewWindow) -> Result<Option<Folder>, String> {
    let path = if let Some(root) = test_folder() {
        root
    } else {
        let picked = rfd::AsyncFileDialog::new()
            .set_parent(&window)
            .set_title("Choose a folder to sweep")
            .pick_folder()
            .await;
        let Some(folder) = picked else {
            return Ok(None);
        };
        folder.path().to_owned()
    };
    background(app, move |s| s.load(&path).map(Some)).await
}

#[tauri::command]
async fn folder_stats(app: AppHandle, id: String) -> Result<FolderStats, String> {
    background(app, move |s| s.stats(id)).await
}

#[tauri::command]
async fn read_text_head(app: AppHandle, id: String) -> Result<TextHead, String> {
    background(app, move |s| s.text(&id)).await
}

#[tauri::command]
async fn open_item(app: AppHandle, id: String) -> Result<(), String> {
    background(app, move |s| {
        shell::open(s.resolve(&id)?).map_err(io::Error::other)
    })
    .await
}

#[derive(Serialize)]
struct TrashResult {
    id: String,
    ok: bool,
    error: Option<String>,
}

fn process_items(session: &Session, ids: Vec<String>, dry_run: bool) -> Vec<TrashResult> {
    ids.into_iter()
        .map(|id| {
            let result = session
                .resolve(&id)
                .map_err(|e| e.to_string())
                .and_then(|item| {
                    if !dry_run {
                        shell::recycle(&item.path)?;
                        session.forget(&id);
                    }
                    Ok(())
                });
            TrashResult {
                id,
                ok: result.is_ok(),
                error: result.err(),
            }
        })
        .collect()
}

#[tauri::command]
async fn trash_items(app: AppHandle, ids: Vec<String>) -> Result<Vec<TrashResult>, String> {
    let dry_run = cfg!(debug_assertions) && std::env::var_os("BINDER_DRY_RUN").is_some();
    background(app, move |s| Ok(process_items(s, ids, dry_run))).await
}

fn main() {
    tauri::Builder::default()
        .manage(Session::default())
        .setup(|app| {
            let builder = WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?
                .on_navigation(|url| {
                    let origin = url.origin().ascii_serialization();
                    origin == "http://tauri.localhost"
                        || (cfg!(debug_assertions) && origin == "http://127.0.0.1:1420")
                })
                .on_new_window(|_, _| NewWindowResponse::Deny);
            #[cfg(debug_assertions)]
            let builder = if test_folder().is_some() && std::env::var_os("BINDER_SMOKE").is_some() {
                builder
                    .visible(false)
                    .initialization_script(include_str!("../../scripts/smoke.js"))
                    .on_document_title_changed(|window, title| {
                        if title.starts_with("SWEEP:") {
                            println!("{title}");
                            window.app_handle().exit(i32::from(title != "SWEEP:ok"));
                        }
                    })
            } else {
                builder
            };
            builder.build()?;
            Ok(())
        })
        .register_asynchronous_uri_scheme_protocol("binder", |ctx, req, responder| {
            let app = ctx.app_handle().clone();
            tauri::async_runtime::spawn_blocking(move || {
                responder.respond(media::serve(&app.state::<Session>(), req));
            });
        })
        .invoke_handler(tauri::generate_handler![
            pick_folder,
            folder_stats,
            read_text_head,
            open_item,
            trash_items
        ])
        .run(tauri::generate_context!())
        .expect("failed to start Bin-der");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dry_run_reports_individual_errors_and_keeps_files() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("sample.txt");
        std::fs::write(&file, "keep").unwrap();
        let session = Session::default();
        let id = session.load(dir.path()).unwrap().entries[0].id.clone();
        let results = process_items(&session, vec!["invalid".to_owned(), id], true);
        assert!(!results[0].ok);
        assert!(results[1].ok);
        assert!(file.exists());
    }
}
