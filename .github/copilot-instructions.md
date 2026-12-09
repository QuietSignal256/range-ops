# Copilot instructions for Range Utility

## Protect the working application
- Treat `main` as the stable, deployable baseline. Never make changes directly on `main`.
- Perform all development on a dedicated feature branch and propose changes through a pull request.
- Never merge, publish, or deploy changes without the repository owner's explicit approval.
- Before editing, inspect the current files and identify the smallest set of files required.
- Do not perform broad refactors, redesigns, formatting sweeps, or unrelated cleanup.

## Scope control
- Make only the changes explicitly requested in the current task.
- Do not change application navigation, page visibility, routing, or the home screen unless the task specifically requires it.
- Do not change qualification content, stage briefings, scoring standards, or `stages.json` when working on timer layout or general timer presentation.
- Do not alter the charcoal-and-gold visual identity, typography, spacing, or existing page layouts outside the requested scope.
- Do not remove, rename, or repurpose existing files, IDs, classes, data attributes, or public interfaces without first explaining why and obtaining approval.
- Keep the standalone timer in `standalone-timer.js` and the stage-page timer in `stage-timer.js`. A change to one must not unintentionally change the other.
- Keep timer-only presentation rules in `timer-styles.css`, scoped beneath `[data-standalone-countdown]` or `[data-stage-countdown]`.
- Do not put timer-specific rules in `styles.css` or timer logic in `app.js`.
- Keep both timer scripts independent from qualification/course data and navigation code. They must not share mutable state.
- Keep the standalone timer accessible only from its home-screen tile. Keep the stage timer immediately below the stage briefing on stage-detail pages.
- Preserve the existing timer controls and general-purpose countdown behavior unless the task explicitly requests a change.

## Safety and feature boundaries
- Treat timers in this project as general-purpose elapsed/countdown utilities only.
- Do not add or modify firearm-use timing cues, PAR tones, delayed-start firing cues, or other operational firing-timer behavior.
- Do not add features that coordinate a timer with firearm handling, shooting stages, or firing actions.

## Change and review requirements
- State the exact files you intend to change before editing.
- Keep each change small and focused; do not bundle unrelated fixes.
- After editing, summarize every changed file and why it changed.
- Review the complete diff for accidental changes, especially to qualification data, navigation, shared CSS, and unrelated pages.
- Run available checks and test the affected page plus the main page, safety page, medical page, course list, course detail, and stage detail.
- If a requested change cannot be isolated safely, stop and explain the dependency instead of expanding the scope.
- Do not claim that a change was tested, deployed, or verified unless that specific check was actually completed.
