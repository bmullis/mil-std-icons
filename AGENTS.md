# Working in MIL-STD Icons

Ask one question at a time, including during grilling sessions. Present clickable options, mark the recommended choice and briefly explain it. Wait for the user's answer before asking the next question.

Use the [backlog](docs/backlog.md) as the local issue tracker. When completing a task, update its checkbox and link its result in the same change. Add new tasks with an observable completion criterion.

Keep PR titles focused strictly on this project's own capabilities (do not name competing libraries in PR titles).

## Orca development workflow & QA before PRs and merges

- Do each feature, bug fix, or PR in its own **top-level Orca worktree** (`--worktree new-top-level`) targeting `main` using an appropriately leveled `antigravity` worker agent, and tell the worker to report back via `worker_done` (branch, commit SHA, verification results). Use child worktrees (`--worktree new-child`) only for sub-PRs of a larger feature branch.
- When an implementation worker finishes, spawn an `antigravity` review agent in that worktree to verify the work; loop findings back to the worker until approved.
- After the review agent approves a worktree's changes, run live browser/visual verification (Playwright SVG rendering, dark/light/low-light contrast, and MapLibre/React smoke checks) before opening or merging PRs targeting `main`.

## Agent skills

The repository includes the 27 skills in Matt Pocock's release manifest at commit `1fffdf0c54d934d4cde43044cdf7477ec5284dfd`. Their MIT license accompanies the local copies. [Upstream manifest](https://github.com/mattpocock/skills/blob/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/.claude-plugin/plugin.json) · [Installed skills](.agents/skills/) · [License](.agents/skills/LICENSE-mattpocock.md)

Use the [local tracker conventions](docs/agents/issue-tracker.md) for planning and the [triage labels](docs/agents/triage-labels.md) when triaging. See the [domain documentation layout](docs/agents/domain.md) when recording terminology or design decisions.
