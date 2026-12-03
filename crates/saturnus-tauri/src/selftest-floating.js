// The Mac window through the real webview: the skins, then keys on a running
// 48GX. SATURNUS_SELFTEST=<48GX ROM> SATURNUS_SELFTEST_SCRIPT=floating.
(async () => {
  const log = (line) => window.__TAURI__.core.invoke("selftest_log", { line });
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (probe, what) => {
    for (let i = 0; i < 100; i++) {
      if (await probe()) return;
      await sleep(50);
    }
    throw new Error(`${what} (${innerWidth} × ${innerHeight}). ${window.saturnus?.store.state.message ?? ""}`);
  };
  try {
    location.hash = "#/calculator";
    await until(() => window.saturnus?.skinKey("enter"), "calculator did not start");
    const app = window.saturnus;
    const root = document.getElementById("calculator-view");
    const floating = () => root.classList.contains("floating-calculator");
    const normal = { width: innerWidth, height: innerHeight };
    const restored = () => innerWidth === normal.width && innerHeight === normal.height;
    const action = (id) => app.palette.actions().find((a) => a.id === id);
    for (const model of app.store.state.models) {
      app.store.set({ model });
      const calc = root.querySelector("sat-calculator");
      await until(() => calc.skinModel === model, `${model} did not draw`);
      document.getElementById("float-calculator").click();
      await until(() => {
        const rect = calc.querySelector(".skin").getBoundingClientRect();
        return floating() && Math.abs(rect.width - innerWidth) <= 2 && Math.abs(rect.height - innerHeight) <= 2;
      }, `${model} did not fit its window`);
      if (getComputedStyle(document.body).backgroundColor !== "rgba(0, 0, 0, 0)" || document.getElementById("panel").getClientRects().length) throw new Error("the desk or controls still show");
      await action("on-top").run();
      if (action("on-top").title !== "Stop keeping on top") throw new Error("could not pin the window");
      calc.querySelector("g.case path").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
      const restore = document.querySelector('[aria-label="Calculator window"] [role="menuitem"]');
      if (!restore) throw new Error("the case has no window menu");
      restore.click();
      await until(() => !floating() && restored(), `${model} did not restore the original window`);
      await log(`floating ${model}: fit, pin and restore passed`);
    }
    await app.backend.request("boot", { model: "48gx" });
    const boot = (await app.stats()).emulatedMs;
    await until(() => app.stats().then((s) => s.emulatedMs >= boot + 2000 && s.loop === "sleep"), "48GX did not settle");
    await action("float").run();
    for (const name of ["7", "enter"]) {
      const key = app.skinKey(name);
      const opts = { bubbles: true, pointerId: 1, isPrimary: true };
      key.dispatchEvent(new PointerEvent("pointerdown", opts));
      await sleep(120);
      key.dispatchEvent(new PointerEvent("pointerup", opts));
      await sleep(250);
    }
    const seven = () => app.backend.stack().then((s) => s[0]?.text === "7", () => false);
    await until(seven, "the floating calculator did not take the keys");
    await action("float").run();
    await until(seven, "the stack changed on return");
    await log("floating 48gx: keys and stack passed");
    await action("float").run();
    location.hash = "#/";
    await until(() => !floating() && restored(), "Home kept the floating window");
    await log("floating: Home restored the window");
  } catch (err) {
    await log(`FAILED ${err}: ${err?.stack ?? ""}`);
  }
  await log("done");
})();
