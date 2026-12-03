// The Mac app's calculator-only window. The skin, keyboard and machine stay
// mounted. Its case doubles as the title bar; keys and the display keep their
// own clicks and menus.
import { openMenu } from "./shared/components/menu.js";

export function attachFloating(root, calc, { invoke, nativeWindow, report }) {
  let on = false;
  let pinned = false;
  let changing = Promise.resolve();

  // A second command (including leaving the view) waits for the resize.
  function set(open) {
    changing = changing.then(async () => {
      if (open === on) return;
      let sizes = null;
      if (open) {
        if (root.querySelector(".stage.fs")) throw new Error("Leave fullscreen first.");
        const skin = calc.querySelector(".skin").getBoundingClientRect();
        if (!skin.width || !skin.height) throw new Error("Wait for the calculator to be drawn.");
        // A stacked clamshell can scroll in the normal view. Fit both halves.
        const aspect = skin.width / skin.height;
        const width = Math.max(1, Math.floor(Math.min(skin.width, innerHeight * aspect)));
        sizes = {
          calculator: { width, height: Math.ceil(width / aspect) },
          viewport: { width: innerWidth, height: innerHeight },
        };
      }
      await invoke("set_calculator_window", { sizes });
      on = open;
      pinned = false;
      root.classList.toggle("floating-calculator", on);
      calc.fit();
    }).catch(report);
    return changing;
  }

  function pin() {
    changing = changing.then(async () => {
      if (!on) return;
      await nativeWindow.setAlwaysOnTop(!pinned);
      pinned = !pinned;
    }).catch(report);
    return changing;
  }

  function actions() {
    return [
      { id: "float", title: on ? "Return to the normal window" : "Float calculator", description: on ? "Show the calculator with its controls again." : "Show just the calculator. Drag its case to move it. Right-click the case for window options.", keywords: "float calculator window restore", run: () => set(!on) },
      ...(on ? [{ id: "on-top", title: pinned ? "Stop keeping on top" : "Keep on top", description: "Keep the calculator above other windows.", keywords: "float pin always on top", run: pin }] : []),
    ];
  }

  const caseAt = (e) => on && e.target.closest(".skin svg") && !e.target.closest("[data-key], button, a") && !calc.onDisplay(e);
  calc.addEventListener("mousedown", (e) => {
    if (caseAt(e) && e.button === 0 && !e.ctrlKey) {
      e.preventDefault();
      nativeWindow.startDragging().catch(report);
    }
  });
  calc.addEventListener("contextmenu", (e) => {
    if (!caseAt(e)) return;
    e.preventDefault();
    openMenu({ at: { x: e.clientX, y: e.clientY }, label: "Calculator window", items: actions().map((a) => ({ text: a.title, run: a.run })) });
  });
  return { actions, set, get on() { return on; } };
}
