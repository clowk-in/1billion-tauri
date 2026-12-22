//! A desktop answers each call, so that a page that is the same on all the systems does not break.

#![cfg(desktop)]

use serde_json::{json, Value};
use tauri::{
    ipc::{CallbackFn, InvokeBody},
    test::{get_ipc_response, mock_builder, mock_context, noop_assets, INVOKE_KEY},
    webview::InvokeRequest,
    WebviewWindowBuilder,
};

#[test]
fn a_desktop_answers_unsupported() {
    let mut context = mock_context(noop_assets());

    context.runtime_authority_mut().__allow_command(
        "plugin:onebillion|permission".into(),
        tauri::utils::acl::ExecutionContext::Local,
    );
    context.runtime_authority_mut().__allow_command(
        "plugin:onebillion|register".into(),
        tauri::utils::acl::ExecutionContext::Local,
    );

    let app = mock_builder()
        .plugin(tauri_plugin_onebillion::init())
        .build(context)
        .unwrap();

    let webview = WebviewWindowBuilder::new(&app, "main", Default::default())
        .build()
        .unwrap();

    let call = |command: &str| -> Result<Value, Value> {
        get_ipc_response(
            &webview,
            InvokeRequest {
                cmd: format!("plugin:onebillion|{command}"),
                callback: CallbackFn(0),
                error: CallbackFn(1),
                url: "tauri://localhost".parse().unwrap(),
                body: InvokeBody::default(),
                headers: Default::default(),
                invoke_key: INVOKE_KEY.to_string(),
            },
        )
        .map(|body| body.deserialize().unwrap())
    };

    assert_eq!(call("permission"), Ok(json!("unsupported")));
    assert_eq!(call("register"), Err(json!("unsupported")));
}
