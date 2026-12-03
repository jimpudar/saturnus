//! The Mac's calculator-only window. Keep the same webview and machine, and
//! put the normal window back where it was, even after the page reloads.

use std::sync::Mutex;

use tauri::{LogicalPosition, LogicalSize, Manager, State, WebviewWindow};

#[derive(Default)]
pub(crate) struct Floating(Mutex<Option<NormalWindow>>);

struct NormalWindow {
    position: LogicalPosition<f64>,
    size: LogicalSize<u32>,
    maximized: bool,
}

/// The two sizes the page measures before the change, in logical pixels.
/// WKWebView can extend behind the title bar, but set_size takes the visible
/// content size, so use the page's viewport when restoring the window.
#[derive(serde::Deserialize)]
pub(crate) struct WindowSizes {
    viewport: LogicalSize<u32>,
    calculator: LogicalSize<u32>,
}

impl NormalWindow {
    fn capture(window: &WebviewWindow, size: LogicalSize<u32>) -> tauri::Result<Self> {
        Ok(Self {
            position: window.outer_position()?.to_logical(window.scale_factor()?),
            size,
            maximized: window.is_maximized()?,
        })
    }

    fn float(&self, window: &WebviewWindow, size: LogicalSize<u32>) -> tauri::Result<()> {
        if self.maximized {
            window.unmaximize()?;
        }
        window.set_min_size(None::<LogicalSize<u32>>)?;
        window.set_resizable(false)?;
        window.set_decorations(false)?;
        window.set_size(size)
    }
    fn restore(&self, window: &WebviewWindow) -> tauri::Result<()> {
        window.set_always_on_top(false)?;
        window.set_resizable(true)?;
        window.set_decorations(true)?;
        let config = window
            .config()
            .app
            .windows
            .iter()
            .find(|w| w.label == window.label());
        let minimum = config.and_then(|w| Some(LogicalSize::new(w.min_width?, w.min_height?)));
        window.set_min_size(minimum)?;
        window.set_size(self.size)?;
        window.set_position(self.position)?;
        if self.maximized {
            window.maximize()?;
        }
        Ok(())
    }
}

/// `sizes` fits the window to the whole skin. Without it, restore the
/// normal window. Retain its geometry until restoration succeeds.
#[tauri::command]
pub(crate) fn set_calculator_window(
    window: WebviewWindow,
    floating: State<'_, Floating>,
    sizes: Option<WindowSizes>,
) -> Result<(), String> {
    let mut saved = floating
        .0
        .lock()
        .map_err(|_| super::internal("window lock"))?;
    if let Some(sizes) = sizes {
        if saved.is_some() {
            return Ok(());
        }
        if window.is_fullscreen().map_err(|e| e.to_string())? {
            return Err("Leave fullscreen first.".into());
        }
        let normal = NormalWindow::capture(&window, sizes.viewport).map_err(|e| e.to_string())?;
        if let Err(e) = normal.float(&window, sizes.calculator) {
            if normal.restore(&window).is_err() {
                *saved = Some(normal);
            }
            return Err(e.to_string());
        }
        *saved = Some(normal);
    } else if let Some(normal) = saved.as_ref() {
        normal.restore(&window).map_err(|e| e.to_string())?;
        *saved = None;
    }
    Ok(())
}
