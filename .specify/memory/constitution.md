# Dotfiles CLI Constitution

## Core Principles

### I. Code Quality First
Every script, configuration, and tool must meet strict quality standards. Code must be readable, maintainable, and follow established conventions. All bash scripts must use `set -euo pipefail` for strict error handling. Functions must be documented with clear purpose, parameters, and return values. Variable names must be descriptive and follow consistent naming conventions. Code reviews must verify adherence to style guides, proper error handling, and documentation completeness before merging.

### II. User Experience Consistency
The CLI must provide a consistent, predictable, and delightful user experience across all commands and platforms. Every command follows a uniform interface pattern: `dotfiles <verb> [options] [arguments]`. User feedback is immediate, informative, and actionable. Error messages must clearly state what went wrong and suggest remediation steps. Success messages confirm actions taken. Interactive prompts use clear yes/no defaults. Output supports both human-readable formats (with color and formatting) and machine-readable formats (JSON) via `--json` flag. Progress indicators are shown for long-running operations. Dry-run mode (`--dry-run`) is available for all state-changing operations.

### III. Test-First Development (NON-NEGOTIABLE)
Test-Driven Development is mandatory for all functionality. The development cycle is strictly enforced: (1) Write tests that describe expected behavior, (2) Get user/stakeholder approval on test scenarios, (3) Verify tests fail (Red), (4) Implement minimal code to pass tests (Green), (5) Refactor while keeping tests green. No code is merged without corresponding tests. This applies to both unit tests (individual functions, error handling, edge cases) and integration tests (command workflows, cross-platform behavior, sync operations).

### IV. Integration & Cross-Platform Testing
Integration tests are required for critical user workflows and cross-platform compatibility. Every user story acceptance scenario must have corresponding integration tests. Focus areas requiring integration testing include: bootstrap process on fresh systems, tool installation across platforms (macOS, Linux), dotfile symlink creation and conflict resolution, sync operations with version detection, git repository operations, and platform-specific command execution. Tests must run in isolated environments that simulate real-world conditions. CI/CD pipelines must validate all tests on multiple platforms before merging.

### V. Resilience & Error Recovery
The system must gracefully handle failures and never leave machines in broken states. Every operation that can fail must have explicit error handling with user-friendly messages. Network failures during sync must be resumable without re-running successful steps. Tool installation failures must not halt the entire sync process; instead, log failures and continue with remaining tools, then provide a summary. File operations must validate preconditions (permissions, disk space, conflicts) before making changes. Interrupted operations must be detectable and recoverable. All error paths must be tested. Rollback capabilities via git history must be clearly documented.

### VI. Performance & Efficiency
Operations must be performant and respectful of user time. Sync operations must be optimized to only install/update what has changed. Version checks must be parallelized where possible. File operations must minimize disk I/O. Bootstrap process must complete in under 15 minutes excluding large downloads (SC-001). Commands must provide immediate feedback (spinner/progress) for operations taking more than 2 seconds. Caching strategies should be employed for version detection and platform checks. Performance regressions must be caught in CI through benchmarking critical operations.

## Performance Standards

### Response Time Requirements
- Interactive commands (status, list): < 500ms response time
- Dry-run operations: < 2 seconds for manifest analysis
- Sync operation initialization: < 3 seconds to start first action
- Version detection per tool: < 5 seconds (parallelized across tools)
- Bootstrap script download and execution: < 30 seconds (excluding tool installations)

### Resource Constraints
- Maximum memory footprint: 100MB during normal operations
- Disk space overhead: Minimal (configuration YAML + scripts, no local caching of large artifacts)
- Network efficiency: Batch operations where possible, fail fast on connectivity issues
- Concurrent operations: Support up to 10 parallel tool installations during sync

### Scalability Targets
- Support managing 50+ tools per configuration without performance degradation
- Handle 100+ dotfiles and scripts efficiently
- Process platform-specific configurations without duplication overhead

## Quality Gates

### Pre-Merge Requirements
1. **All tests pass**: Unit tests, integration tests, and platform-specific tests must pass on macOS and Linux
2. **Code coverage**: Minimum 80% coverage for new code, with critical paths at 100%
3. **Linting passes**: Shellcheck for bash scripts, adherence to style guides
4. **Documentation updated**: README, command help text, and inline comments reflect changes
5. **Performance benchmarks**: No regressions on critical path operations
6. **Security review**: No secrets in code, proper input validation, safe file operations

### Code Review Standards
- At least one approval from a maintainer required
- Reviewer must verify test coverage and quality
- Reviewer must validate user experience consistency
- Complex logic requires additional technical review
- Security-sensitive changes require security-focused review

### Release Criteria
- All acceptance scenarios from user stories have passing integration tests
- Bootstrap script tested on fresh VM/container for target platforms
- Success criteria metrics validated (SC-001 through SC-007)
- CHANGELOG updated with user-facing changes
- Version number follows semantic versioning (MAJOR.MINOR.PATCH)

## Security & Safety Requirements

### Security Principles
- Never commit secrets to repository; warn users about sensitive data in dotfiles
- Validate all user inputs and file paths to prevent injection attacks
- Use secure protocols (HTTPS) for all network operations
- Symlink operations must validate targets to prevent directory traversal
- Tool installation commands must be explicit in manifest (no dynamic code execution)

### Data Safety
- Always prompt before overwriting existing files or configurations
- Backup existing files before replacement (user-approved)
- Validate YAML manifest against schema before executing operations
- Git operations must not use `--force` flags without explicit user confirmation
- Maintain audit trail of all system-modifying operations in logs

### Platform Security
- Respect platform-specific security mechanisms (permissions, sandboxing)
- Installation commands must not require unnecessary sudo escalation
- Validate package manager commands before execution
- Detect and warn about insecure tool sources

## Governance

### Constitutional Authority
This constitution supersedes all other development practices, guidelines, and conventions. All technical decisions, implementation choices, and feature designs must align with these core principles. When conflicts arise between convenience and constitutional principles, principles win. When speed and quality conflict, quality wins.

### Decision Framework
1. **Principle-First**: Every technical decision must reference which constitutional principle(s) it serves
2. **User Value**: Features and changes must demonstrate clear user value aligned with success criteria
3. **Test-Driven**: Implementation decisions must be validated through tests first
4. **Simplicity Bias**: When multiple approaches satisfy requirements, choose the simpler, more maintainable option (YAGNI principle)
5. **Cross-Platform Thinking**: Consider platform differences early in design, not as afterthoughts

### Amendment Process
Constitutional amendments require:
1. Documented rationale explaining why the change is necessary
2. Impact assessment on existing code and practices
3. Approval from all active maintainers
4. Migration plan for bringing existing code into compliance
5. Update to version number and Last Amended date

### Compliance Verification
- All pull requests must include a compliance statement identifying which principles guide the changes
- Code reviews must explicitly verify constitutional compliance
- CI/CD pipelines enforce automated compliance checks (linting, testing, performance)
- Quarterly audits review codebase adherence to principles
- Non-compliant code must be flagged for remediation with clear timeline

### Enforcement
- PRs that violate core principles (especially Test-First and UX Consistency) are blocked until compliant
- Complexity that isn't justified by constitutional principles must be simplified
- Performance regressions that violate standards are treated as critical bugs
- Security violations are grounds for immediate rollback and hotfix

**Version**: 1.0.0 | **Ratified**: October 19, 2025 | **Last Amended**: October 19, 2025
