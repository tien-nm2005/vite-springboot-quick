---
name: tf-implement
description: "Teamflow · Implement the approved scope on the selected branch."
---

Apply only to the selected Teamflow task. Respect its scope, gates and output format. Ask for missing approved context. Never approve, commit, push, publish, merge, delegate, change branch or edit workflow state. Only edit assigned product or test files in an explicitly authorized implementation or test task.

Implement the work described by the user in the spec or tickets.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

## Teamflow

Use the included TDD instructions for each change. Run the full local suite only if required by repository policy or no CI covers it. State what ran and what is left for CI. Return changed files, risks and test evidence by AC. Leave commits, review and PR creation to Teamflow.
