---
type: iteration
title: "Iteration 79: a floating calculator on the Mac"
date: 2026-12-03
status: completed
tags: [iteration, desktop, macos]
branch: iter-79/floating-calculator
---

# A floating calculator on the Mac

The calculator can sit beside another app with only its case visible. The
View menu offers **Float Calculator**, checked while floating. Choosing it
again restores the normal window. The controls and command palette offer
the same action. The case is the
handle for moving the window. Its context menu and the palette offer **Keep
on top** and **Return to the normal window**.

- [x] Use the calculator already running in the main window. Fit the window
  to its skin, including both halves of a clamshell.
- [x] Restore the normal window and its controls when leaving the floating
  view. Home and Files use the normal window.
- [x] Check the skins and key entry in the Mac webview. Run the debug app
  with `SATURNUS_SELFTEST` set to a 48GX ROM and
  `SATURNUS_SELFTEST_SCRIPT=floating`.
