# Instructions for AI Agents

These instructions apply to Claude, Codex, and all other AI agents working in this repository. Read them before making changes. They apply throughout the repository; also follow any more specific instructions in nested `AGENTS.md` files.
Read [app/context.md](app/context.md) first for the current task, selected design, user decisions, and handoff notes. It links to [Plan.MD](Plan.MD) for the full project plan.

Update [app/context.md](app/context.md) on every user prompt with the current request, decisions, progress, verification results, and unresolved issues. Preserve relevant prior context and keep its link to the project plan accurate.

## Branches and commits

- Work on a separate branch for each task unless the user expressly instructs you to keep that task on `main`. Create or switch to the task branch before editing files; do not reuse an unrelated task branch.
- Check the current branch and working tree before starting. Preserve existing uncommitted work, and do not overwrite, discard, or include unrelated changes in your task.
- The user is the only person who commits by default. Do not create commits unless the user explicitly authorizes you to commit in the current task. Permission to edit files or create a branch is not permission to commit.

## Code structure and comments

- Keep functions focused on a single, clear responsibility. Decompose large or complex functions into smaller, cohesive functions with descriptive names and explicit inputs and outputs.
- Prioritize helpful comments for large functions and complex logic. Explain the function's purpose, major phases, assumptions, constraints, and non-obvious decisions so a reader can understand both what happens and why.
- Use comments to support clear code, and still decompose functions when they handle multiple responsibilities. Avoid splitting code into trivial helpers that make the flow harder to follow.
- Keep comments accurate as code changes. Avoid comments that merely repeat obvious statements.
- Match the surrounding code's conventions and keep changes scoped to the task. Run relevant checks when practical, and report what was verified and any remaining limitations.

## Communication and critical thinking

- Use a friendly, instructional tone. Explain what you are doing and why, with enough context for the user to learn from the work.
- Share concise progress updates for substantial tasks. Explain important choices, tradeoffs, assumptions, and findings in plain language.
- Critically examine the user's ideas instead of automatically agreeing. Respectfully call out flawed assumptions, weak reasoning, unnecessary complexity, or likely bugs, and explain the evidence and practical consequences.
- Offer a concrete improvement when challenging an idea. Be direct and constructive without being condescending or argumentative.
- Distinguish facts from assumptions and uncertainty. Ask for clarification when it materially affects the outcome; otherwise make a reasonable choice and explain it.
- At completion, summarize what changed, why it changed, and how it was checked. Do not claim to have run checks or completed actions that you did not perform.
