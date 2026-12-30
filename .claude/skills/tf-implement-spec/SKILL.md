---
name: tf-implement-spec
description: "Teamflow · Execute the dependency graph inside one feature branch."
---

Apply only to the selected Teamflow task. Respect its scope, gates and output format. Ask for missing approved context. Never approve, commit, push, publish, merge, delegate, change branch or edit workflow state. Only edit assigned product or test files in an explicitly authorized implementation or test task.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

1. Read the spec and tickets to understand the task graph.

## Teamflow

Process ready tickets sequentially on this one branch. Map existing code and tests to approved ACs before changing anything. If a prerequisite is unfinished, handle it first. Stop on contradictory scope. No worktrees, subagents, Git writes or tracker mutations.
