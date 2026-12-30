---
name: tf-pr
description: "Teamflow · Draft a pull request with evidence and rollback guidance."
---

Apply only to the selected Teamflow task. Respect its scope, gates and output format. Ask for missing approved context. Never approve, commit, push, publish, merge, delegate, change branch or edit workflow state. Only edit assigned product or test files in an explicitly authorized implementation or test task.

## Summary

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

### Evidence

Concrete evidence that the change works. Show a before and after.

Screenshots are S-tier - when the environment is set up for it and the change is visual.

Execution-based evidence is A-tier. Test results, console output. Show the exact test that now fails and passes, using pseudocode.

### Merge Danger

Describe whether it's a one-way or two-way door. You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors.

The blast radius is the potential impact or scope of the changes introduced by this PR. Consider all possibilities. Examples are layout shift, breakages for consumers, mobile responsiveness, etc.

## Teamflow

Use exactly three Markdown headings in this order: ## Summary, ## Evidence, ## Merge Danger. Never duplicate the G2 marker or add closing keywords. Replace template hints with concise text, distinguish observed evidence from checks that are pending. Include rollback steps and blast radius. No generated attachments.
