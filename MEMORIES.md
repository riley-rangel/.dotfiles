# Repository Memories

A living record of decisions, discoveries, and context not apparent from reading the code.

---

## Tool scope

`pendulo` is being built and maintained in this repository. The plan is to eventually extract it to its own repository. Design and package it accordingly — don't couple the tool implementation to this repo's specific dotfiles content.

## v1 scope is intentionally narrow

v1 covers only shell config and dotfile symlinking from a remote git repository. Package installs, app configuration, setup scripts, and machine-specific overrides are explicitly deferred. When a new capability is requested, check `SPEC.md` — if it isn't in the v1 scope section, treat it as a future concern.

## Conflict resolution is intentionally minimal

When `pendulo sync` encounters a git conflict, the v1 behavior is to surface it to the user and stop. No automated resolution, no merge strategies. This was a deliberate choice to keep the implementation simple while the tool is still being defined.

## Symlinks are the source of truth, not copies

`pendulo` symlinks dotfiles from the cloned repository into their expected locations. Editing a symlinked file is the same as editing the source. This is intentional — there is no shadow copy or diffing mechanism. If this causes problems, revisit then.
