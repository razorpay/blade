# PR Screenshots: Before / After Is Required for UI Changes

Every razorpay/blade pull request that changes the UI must have a filled `## Before / After` section in its description. PRs titled `docs`, `test`, `chore`, `ci` or `build` can skip it, unless they do change the UI.

- Before running `gh pr create`, `/create-pr`, or any step that opens or rewrites a Blade PR description, load the **`pr-screenshots`** skill and follow it.
- Visual changes: embed real before and after screenshots (or GIFs for motion) of the same stories, side by side.
- New components or variants: `N/A (new)` for before, real after.
- Any other PR with no visual change: keep the section and write `No visual change: <reason>`.
- If a PR that needs the section was opened without it, add it with `gh pr edit` before reporting the PR as done.
- Do not ask the user for the screenshots first. Capture them yourself; ask only if Storybook cannot be run.
