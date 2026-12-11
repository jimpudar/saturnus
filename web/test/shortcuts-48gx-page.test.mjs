import assert from "node:assert/strict";
import { test } from "node:test";
import { fake, page } from "./hiddenkeys-helpers.mjs";

test("48GX shortcuts press and release the drawn keys and can be recorded in the dialog", { timeout: 90_000 }, async (t) => {
  const p = await page(t);
  if (!p) return;
  assert.equal(await p.ev(fake("48gx")), "48gx");
  const tap = async (code, key, modifiers = 0) => {
    await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", code, key, modifiers });
    // The modifier may be up before the key itself.
    await p.send("Input.dispatchKeyEvent", { type: "keyUp", code, key });
  };
  const alt = 1, shift = 8;
  const keys = [
    ["neg", "Minus", "-", alt], ["eex", "KeyX", "x", alt],
    ["del", "Delete", "Delete"], ["backspace", "Backspace", "Backspace"],
    ["sin", "KeyI", "Dead", alt], ["cos", "KeyC", "c", alt], ["tan", "KeyT", "t", alt],
    ["sqrt", "KeyQ", "q", alt], ["power", "Digit6", "^", shift], ["inv", "Slash", "/", alt],
  ];
  for (const [, code, key, modifiers] of keys) await tap(code, key, modifiers);
  assert.deepEqual(await p.sent(), keys.flatMap(([id]) => [`down ${id}`, `up ${id}`]));

  await tap("KeyK", "k", alt);
  assert.equal(await p.ev("window.saturnus.shortcuts.isOpen()"), true);
  const rows = await p.ev(`[...document.querySelectorAll(".group-calculator tr")].map((r) => r.dataset.id)`);
  for (const [id] of keys) assert.ok(rows.includes(id), id);
  await p.ev(`document.querySelector('tr[data-id="power"] [data-act="add"]').click()`);
  assert.equal(await p.ev("window.saturnus.shortcuts.recording"), "power");
  await tap("KeyP", "p", alt);
  assert.deepEqual(await p.ev('window.saturnus.bindings.keys("power")'), ["Alt+KeyP"]);
  await p.ev(`new Promise((resolve) => {
    document.querySelector(".shortcuts").addEventListener("close", () => resolve(true), { once: true });
    document.querySelector(".shortcuts-done").click();
  })`);
  await p.clear();
  await tap("KeyP", "p", alt);
  assert.deepEqual(await p.sent(), ["down power", "up power"]);

  assert.equal(await p.ev(fake("48sx")), "48sx");
  await tap("KeyP", "p", alt);
  await tap("KeyQ", "q", alt);
  assert.deepEqual(await p.sent(), []);
  await tap("Delete", "Delete");
  assert.deepEqual(await p.sent(), ["down del", "up del"]);
  await tap("KeyK", "k", alt);
  assert.equal(await p.ev(`document.querySelector('.group-calculator tr[data-id="power"]') !== null`), false);
  assert.deepEqual(p.errors, []);
});
