---
trigger: model_decision
description: "Use when refining, styling, or testing UI components."
---

# UI Development Rules

- Always use the global `ui-ux-pro-max` skill when refining, styling, or designing UI components.
- Keep diffs minimal and focused on the requested UI changes.
- Never touch backend files (`backend/`).
- Verify all UI changes by running `npm run build` in `frontend/`.
