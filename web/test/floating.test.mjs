// The native View menu, controls and palette share one queue of window changes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { attachFloating } from "../floating.js";

test("View toggles in order and the checkmark follows the actual window", async (t) => {
  Object.assign(globalThis, { innerWidth: 1100, innerHeight: 900 });
  t.after(() => { delete globalThis.innerWidth; delete globalThis.innerHeight; });

  let click, menu, error;
  const changes = [];
  const root = { hidden: false, querySelector: () => null, classList: { toggle() {} } };
  const calc = { addEventListener() {}, fit() {}, querySelector: () => ({ getBoundingClientRect: () => ({ width: 377, height: 837 }) }) };
  const floating = attachFloating(root, calc, {
    nativeWindow: { async listen(name, run) { assert.equal(name, "toggle-float-calculator"); click = run; } },
    async invoke(name, args) {
      if (name === "set_float_menu") menu = args;
      else if (name === "set_calculator_window") changes.push(Boolean(args.sizes));
      else assert.fail(name);
    },
    report: (err) => { error = err; },
  });

  await Promise.all([click(), click()]);
  assert.deepEqual(changes, [true, false]);
  assert.deepEqual(menu, { enabled: true, checked: false });

  await floating.set(true);
  assert.equal(menu.checked, true);
  await click();
  assert.equal(menu.checked, false);

  root.querySelector = () => ({});
  await click();
  assert.match(error.message, /fullscreen/);
  assert.equal(menu.checked, false);

  root.hidden = true;
  await click();
  assert.deepEqual(menu, { enabled: false, checked: false });
  assert.deepEqual(changes, [true, false, true, false]);
});
