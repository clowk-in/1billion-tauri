const COMMANDS: &[&str] = &[
    "permission",
    "request_permission",
    "register",
    "unregister",
    "listen",
    "register_listener",
    "remove_listener",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .ios_path("ios")
        .build();
}
