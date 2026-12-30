---
name: tf-triage
description: "Teamflow · Classify the selected request before G1."
---

Apply only to the selected Teamflow task. Respect its scope, gates and output format. Ask for missing approved context. Never approve, commit, push, publish, merge, delegate, change branch or edit workflow state. Only edit assigned product or test files in an explicitly authorized implementation or test task.

## Roles

Two **category** roles:

- `bug`: something is broken
- `enhancement`: new feature or improvement

Five **state** roles:

- `needs-triage`: maintainer needs to evaluate
- `needs-info`: waiting on reporter for more information
- `ready-for-agent`: fully specified, ready for an AFK agent
- `ready-for-human`: needs human implementation
- `wontfix`: will not be actioned

## Triage Notes

**What we've established so far:**

- point 1
- point 2

**What we still need from you (@reporter):**

- question 1
- question 2

## Teamflow

Use the categories only as recommendations. Fill the notes from the supplied observations. Distinguish missing evidence from decisions. Never assign, label or close an issue.
