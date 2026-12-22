//! A desktop has no push here. Each call has an answer, so a page that is the same on all the systems does
//! not break.

const UNSUPPORTED: &str = "unsupported";

#[tauri::command]
pub fn permission() -> &'static str {
    UNSUPPORTED
}

#[tauri::command]
pub fn request_permission() -> &'static str {
    UNSUPPORTED
}

/// The page makes a `PushError` of it.
#[tauri::command]
pub fn register() -> Result<(), &'static str> {
    Err(UNSUPPORTED)
}

#[tauri::command]
pub fn unregister() {}

#[tauri::command]
pub fn listen() {}

#[tauri::command]
pub fn register_listener() {}

#[tauri::command]
pub fn remove_listener() {}
