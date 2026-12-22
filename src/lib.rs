//! Push notifications with [1billion](https://1billion.clowk.in) in a Tauri app.
//!
//! The work is in the native SDKs (`1billion-swift` and `1billion-kotlin`). This crate only connects them to
//! the page, so all the calls are in the npm package `@clowk/1billion-tauri`.

use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

#[cfg(desktop)]
mod desktop;

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_onebillion);

/// The plugin. Add it to the builder of the app: the native side must start before the first screen, so
/// that the tap that opened the app is not lost.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    let builder = Builder::new("onebillion");

    #[cfg(desktop)]
    let builder = builder.invoke_handler(tauri::generate_handler![
        desktop::permission,
        desktop::request_permission,
        desktop::register,
        desktop::unregister,
        desktop::listen,
        desktop::register_listener,
        desktop::remove_listener,
    ]);

    builder
        .setup(|_app, _api| {
            #[cfg(target_os = "ios")]
            _api.register_ios_plugin(init_plugin_onebillion)?;

            #[cfg(target_os = "android")]
            _api.register_android_plugin("clowk.onebillion.tauri", "OneBillionPlugin")?;

            Ok(())
        })
        .build()
}
