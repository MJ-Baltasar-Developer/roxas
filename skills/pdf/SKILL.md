---
name: pdf
description: Combine the Roxas chapters into one thesis-style PDF.
disable-model-invocation: true
---

# PDF

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/pdf.mjs" --project .`
   It needs Edge, Chrome, or Chromium, and writes `docs/roxas/<project>.pdf`.
2. If you can view PDF pages here, check the cover, a table, and any page with a diagram. If you cannot, ask the user to look. Fix cut-off tables or missing images in the chapters, then run it again.
3. Give the user the path. Say which chapters are still missing.
