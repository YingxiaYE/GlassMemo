use std::fs;
use std::path::PathBuf;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewWindow,
};

fn data_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app_data_dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create data dir: {e}"))?;
    Ok(dir.join("glassmemo_data.json"))
}

#[tauri::command]
fn load_data(app: AppHandle) -> Result<Option<String>, String> {
    let path = data_file_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(&path)
        .map(Some)
        .map_err(|e| format!("Failed to read data file: {e}"))
}

#[tauri::command]
fn save_data(app: AppHandle, content: String) -> Result<(), String> {
    let path = data_file_path(&app)?;
    fs::write(&path, content).map_err(|e| format!("Failed to write data file: {e}"))
}

#[tauri::command]
fn set_pin_mode(window: WebviewWindow, pinned: bool) -> Result<(), String> {
    if pinned {
        window
            .set_always_on_bottom(false)
            .map_err(|e| e.to_string())?;
        window
            .set_always_on_top(true)
            .map_err(|e| e.to_string())?;
    } else {
        window
            .set_always_on_top(false)
            .map_err(|e| e.to_string())?;
        window
            .set_always_on_bottom(true)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn reset_window_position(window: WebviewWindow) -> Result<(), String> {
    if let Ok(Some(monitor)) = window.current_monitor() {
        let scale = monitor.scale_factor();
        let size = monitor.size();
        let pos = monitor.position();

        let target_w = (340.0 * scale) as u32;
        let target_h = (480.0 * scale) as u32;
        let margin = (24.0 * scale) as i32;
        let top_offset = (48.0 * scale) as i32;

        let x = pos.x + size.width as i32 - target_w as i32 - margin;
        let y = pos.y + top_offset;

        let _ = window.set_size(PhysicalSize::new(target_w, target_h));
        let _ = window.set_position(PhysicalPosition::new(x, y));
    }
    Ok(())
}

fn apply_native_glass(window: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
        let _ = apply_vibrancy(window, NSVisualEffectMaterial::HudWindow, None, Some(20.0));
    }

    #[cfg(target_os = "windows")]
    {
        use window_vibrancy::{apply_acrylic, apply_blur};
        if apply_acrylic(window, Some((18, 22, 32, 96))).is_err() {
            let _ = apply_blur(window, Some((18, 22, 32, 110)));
        }
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            {
                app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            }

            if let Some(window) = app.get_webview_window("main") {
                apply_native_glass(&window);
                let _ = reset_window_position(window.clone());
                let _ = set_pin_mode(window.clone(), false);
            }

            let show_i = MenuItem::with_id(app, "show", "Show / Focus GlassMemo", true, None::<&str>)?;
            let pin_i = MenuItem::with_id(app, "toggle_pin", "Toggle Pin (Always on Top)", true, None::<&str>)?;
            let reset_i = MenuItem::with_id(app, "reset_pos", "Reset Window Position", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit GlassMemo", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&show_i, &pin_i, &reset_i, &quit_i])?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("GlassMemo")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "toggle_pin" => {
                        let _ = app.emit("tray-toggle-pin", ());
                    }
                    "reset_pos" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = reset_window_position(w);
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon().cloned() {
                tray_builder = tray_builder.icon(icon);
            }
            let _ = tray_builder.build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_data,
            save_data,
            set_pin_mode,
            reset_window_position
        ])
        .run(tauri::generate_context!())
        .expect("error while running GlassMemo");
}
