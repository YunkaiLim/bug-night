# The AI build-off

Every build-off runs the same way, so the comparison is fair and anyone can check it.

## 1. Pick the request

- Candidates are open issues labeled `build-off-candidate`.
- The issue with the most 👍 reactions at the cut-off time wins. Ties go to the older issue.
- A maintainer copies the issue into a frozen **task text** and posts it as a comment on the issue. All three AIs get exactly that text.

## 2. Same conditions for every AI

| | Rule |
| --- | --- |
| Task | The frozen task text, word for word, plus `AGENTS.md`. |
| Starting point | The same `main` commit, recorded in the task comment. |
| Tools | Each AI uses its own coding agent at its top setting of the same tier. The exact model and setting are written in the pull request. |
| Time budget | Stated in the task comment. Work after the budget is not merged. |
| Human help | None on the code. A maintainer only starts the run and opens the pull request. |
| Tests | `npm test` must pass. Hidden acceptance checks, if any, are the same for all three. |

## 3. Branches and previews

- Branch names: `ai/claude/<issue>`, `ai/gpt/<issue>`, `ai/gemini/<issue>`.
- Each branch is published as a playable preview at
  `https://yunkailim.github.io/bug-night/preview/ai-<agent>-<issue>/`.
- Each AI opens a pull request titled `[Build-off #<issue>] <agent>: <title>` and fills in the template: its plan, the steps it took, the first thing that went wrong and how it fixed it.

## 4. Vote

- Play all three previews, then react 👍 on the pull request you like best. One vote per person per build-off.
- Voting stays open for the time given in the task comment.
- The maintainers do not score or rank the entries. Players decide.

## 5. Merge

- The pull request with the most 👍 is merged. Ties go to the smaller change.
- The other branches stay up as previews until the next build-off, then get deleted.
- If the winner breaks something, a follow-up fix is allowed. It is labeled as a fix, not a new entry.

## Video

Build-offs are filmed. The videos show each AI's process (its plan, steps and mistakes) and players' votes. They do not show private information about anyone.
