# Claude Agent Guidelines

Read `SPEC.md`, then `MEMORIES.md` before starting any work.

## Process

- **Plan first.** Present a plan before writing code. Do not implement until it's confirmed.
- **TDD.** Write failing tests before implementation. Use property-based tests when behavior must hold across a range of inputs; example-based tests for specific known cases.
- **Small steps.** Each increment must leave the codebase in a passing state.
- **CI.** All changes must pass the full test suite before merging. Use pull requests — even solo.
- **Refactor continuously** in small steps, with tests as the safety net.

## Design

- **KISS.** Complexity must justify itself.
- **YAGNI.** Add capability only when a concrete requirement demands it.
- **DRY.** Every piece of knowledge has one authoritative home.
- **Single responsibility.** Each unit does one thing clearly.
- **Low coupling.** Modules are independent, interfaces explicit and minimal.
- **Separation of concerns.** UI, domain, and infrastructure are distinct layers with enforced boundaries.

## Code Standards

- Names are self-explanatory. Comments explain *why*, not *what*.
- Style is enforced by tooling. Readable over clever.

## Repository Memories

Update `MEMORIES.md` after any change that produces context a future session would need: a non-obvious decision, a dead end, a discovered constraint. Skip anything already apparent from reading the code or commit history.
