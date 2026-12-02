---
'@razorpay/blade-mcp': patch
---

fix(blade-mcp): upgrade zod and escape build-time env values

- Upgrade `zod` to 4.6.7 and declare it as a direct dependency. The `publish_lines_of_code_metric` tool now accepts at most 1000 `files` entries and 100 `toolsUsed` entries.
- The build step that inlines `NODE_ENV`, the Sentry DSN and the Segment key into `dist/` now writes each value as an escaped string literal, and fails the build if a value does not match its expected format.
