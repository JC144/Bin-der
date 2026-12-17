use crate::{
    kinds::{extension, media_type, MAX_PREVIEW},
    session::Session,
};
use std::{
    fs::File,
    io::{Read, Seek, SeekFrom},
};
use tauri::http::{header, Method, Request, Response, StatusCode as Status};

type Reply = Response<Vec<u8>>;

pub fn serve(session: &Session, req: Request<Vec<u8>>) -> Reply {
    let mut res = response(session, &req)
        .unwrap_or_else(|status| Response::builder().status(status).body(Vec::new()).unwrap());
    let headers = res.headers_mut();
    // Only the app's local webview can request cross-origin reads (e.g. PDF.js).
    if let Some(origin) = req.headers().get(header::ORIGIN) {
        if origin == "http://tauri.localhost"
            || (cfg!(debug_assertions) && origin == "http://127.0.0.1:1420")
        {
            headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin.clone());
        }
    }
    headers.insert(header::CACHE_CONTROL, "no-store".parse().unwrap());
    headers.insert(header::X_CONTENT_TYPE_OPTIONS, "nosniff".parse().unwrap());
    res
}

fn response(session: &Session, req: &Request<Vec<u8>>) -> Result<Reply, Status> {
    if req.method() != Method::GET && req.method() != Method::HEAD {
        return Err(Status::METHOD_NOT_ALLOWED);
    }
    let id = req
        .uri()
        .path()
        .strip_prefix('/')
        .ok_or(Status::BAD_REQUEST)?;
    let item = session.resolve(id).map_err(|_| Status::FORBIDDEN)?;
    if item.kind == "folder" || item.size > MAX_PREVIEW {
        return Err(Status::FORBIDDEN);
    }
    let mime = media_type(&extension(&item.path)).ok_or(Status::FORBIDDEN)?;
    let mut builder = Response::builder()
        .header(header::CONTENT_TYPE, mime)
        .header(header::ACCEPT_RANGES, "bytes");
    let (offset, length) = if let Some(range) = req.headers().get(header::RANGE) {
        let Some((start, end)) = range.to_str().ok().and_then(|r| byte_range(r, item.size)) else {
            return Ok(builder
                .status(Status::RANGE_NOT_SATISFIABLE)
                .header(header::CONTENT_RANGE, format!("bytes */{}", item.size))
                .body(Vec::new())
                .unwrap());
        };
        builder = builder.status(Status::PARTIAL_CONTENT).header(
            header::CONTENT_RANGE,
            format!("bytes {start}-{end}/{}", item.size),
        );
        (start, end - start + 1)
    } else {
        (0, item.size)
    };
    let mut data = Vec::new();
    if req.method() != Method::HEAD {
        let mut file = File::open(item.path).map_err(|_| Status::NOT_FOUND)?;
        file.seek(SeekFrom::Start(offset))
            .map_err(|_| Status::INTERNAL_SERVER_ERROR)?;
        data.resize(length as usize, 0);
        file.read_exact(&mut data)
            .map_err(|_| Status::INTERNAL_SERVER_ERROR)?;
    }
    Ok(builder
        .header(header::CONTENT_LENGTH, length)
        .body(data)
        .unwrap())
}

// WebView2 seeks using single inclusive ranges, including suffix and open-ended forms.
fn byte_range(value: &str, size: u64) -> Option<(u64, u64)> {
    let last = size.checked_sub(1)?;
    let (start, end) = value.strip_prefix("bytes=")?.split_once('-')?;
    if start.is_empty() {
        let len: u64 = end.parse().ok()?;
        return (len > 0).then_some((size.saturating_sub(len), last));
    }
    let start = start.parse().ok()?;
    let end = if end.is_empty() {
        last
    } else {
        last.min(end.parse().ok()?)
    };
    (start <= end).then_some((start, end))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn ranges_handle_seeking_and_eof() {
        assert_eq!(byte_range("bytes=3-", 10), Some((3, 9)));
        assert_eq!(byte_range("bytes=2-22", 10), Some((2, 9)));
        assert_eq!(byte_range("bytes=-4", 10), Some((6, 9)));
        for bad in ["bytes=10-", "bytes=-0", "bytes=6-3", "bytes=1-2,4-5"] {
            assert_eq!(byte_range(bad, 10), None);
        }
        assert_eq!(byte_range("bytes=0-", 0), None);
    }

    #[test]
    fn serves_only_small_allowed_media() {
        let dir = tempfile::tempdir().unwrap();
        let session = Session::default();
        for name in ["file.exe", "file.pdf", "large.png", "video.mp4"] {
            fs::write(dir.path().join(name), b"abcdef").unwrap();
            if name == "large.png" {
                File::create(dir.path().join(name))
                    .unwrap()
                    .set_len(MAX_PREVIEW + 1)
                    .unwrap();
            }
            let folder = session.load(dir.path()).unwrap();
            let entry = folder.entries.iter().find(|e| e.name == name).unwrap();
            let req = Request::builder()
                .uri(format!("/{}", entry.id))
                .header("Range", "bytes=1-3")
                .header("Origin", "http://tauri.localhost")
                .body(vec![])
                .unwrap();
            let res = serve(&session, req);
            if name == "video.mp4" || name == "file.pdf" {
                assert_eq!(res.status(), 206);
                assert_eq!(res.headers()["Content-Range"], "bytes 1-3/6");
                assert_eq!(
                    res.headers()["Access-Control-Allow-Origin"],
                    "http://tauri.localhost"
                );
                assert_eq!(res.body(), b"bcd");
            } else {
                assert_eq!(res.status(), 403);
            }
        }
    }
}
