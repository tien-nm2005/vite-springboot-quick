---
name: tf-e2e
description: "Teamflow · Teamflow evidence from browser tests."
---

Apply only to the selected Teamflow task. Respect its scope, gates and output format. Ask for missing approved context. Never approve, commit, push, publish, merge, delegate, change branch or edit workflow state. Only edit assigned product or test files in an explicitly authorized implementation or test task.

Map each approved AC to an observable Playwright assertion. Start test titles with the exact AC token followed by a space. Prefer user-facing selectors, isolate data, avoid arbitrary sleeps, and attach the requested sanitized evidence using testInfo.attach. Do not claim a passed run without observing one. No changes to product code, CI policy or gate receipts.
