---
name: tf-prototype
description: "Teamflow · Explore a disposable UI or state model before design approval."
---

Apply only to the selected Teamflow task. Respect its scope, gates and output format. Ask for missing approved context. Never approve, commit, push, publish, merge, delegate, change branch or edit workflow state. Only edit assigned product or test files in an explicitly authorized implementation or test task.

A prototype is **throwaway code that answers a question**. The question decides the shape.

4. **Skip the polish.** No tests, no error handling beyond what makes the prototype _runnable_, no abstractions. The point is to learn something fast.
5. **Surface the state.** After every action (logic) or on every variant switch (UI), print or render the full relevant state so the user can see what changed.

## Teamflow

Choose UI or state logic. Return a self-contained HTML example or a small executable state model inside a fenced block in chat. Use synthetic data in memory, with no network, external assets, persistence, scripts from the project or file edits. State what decision this will test.
