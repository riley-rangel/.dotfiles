# Implementation Tasks: Dotfiles CLI

**Feature**: 001-dotfiles-cli  
**Branch**: `001-dotfiles-cli`  
**Date**: October 19, 2025  
**Approach**: Test-Driven Development (TDD) - Bottom-up  
**Estimated Total Time**: 19 hours (2.4 work days)

**Status Legend**: ⏳ Pending | 🔄 In Progress | ✅ Complete | ⛔ Blocked

---

## 🎯 Quick Navigation

| Phase | Tasks | Est. Time | Status |
|-------|-------|-----------|--------|
| [Setup](#phase-0-project-setup) | 3 tasks | 0.5h | ⏳ |
| [Foundation](#phase-1-foundation-layer-1) | 4 tasks | 1h | ⏳ |
| [Validation](#phase-2-validation-layer-2) | 1 task | 0.5h | ⏳ |
| [Utilities](#phase-3-low-level-utilities-layer-3) | 3 tasks | 1.5h | ⏳ |
| [Managers](#phase-4-core-managers-layer-4) | 4 tasks | 2.5h | ⏳ |
| [Orchestration](#phase-5-orchestration-layer-5) | 1 task | 1.5h | ⏳ |
| [Commands](#phase-6-cli-commands-layer-6) | 8 tasks | 4h | ⏳ |
| [Entry Point](#phase-7-entry-point-layer-7) | 1 task | 0.5h | ⏳ |
| [Bootstrap](#phase-8-bootstrap-scripts-layer-8) | 2 tasks | 2h | ⏳ |
| [Integration Tests](#phase-9-integration-tests-layer-9) | 5 tasks | 3h | ⏳ |
| [Documentation](#phase-10-documentation-layer-10) | 3 tasks | 2h | ⏳ |

**Total**: 35 tasks, 19 hours

---

## Phase 0: Project Setup

**Goal**: Initialize repository structure and tooling  
**Time**: 30 minutes  
**Reference**: [implementation-sequence.md Lines 77-111](./implementation-sequence.md#L77-L111)

### Task 0.1: Create Directory Structure

**Status**: ✅ Complete  
**Priority**: P0 (Prerequisite)  
**Est. Time**: 5 minutes  
**Dependencies**: None

**Description**:
Create all source, test, and configuration directories according to the planned structure.

**Commands**:
```bash
mkdir -p src/{commands,core,models,utils,schemas}
mkdir -p tests/{unit/{commands,core,models,utils,schemas},integration,fixtures/{manifests,dotfiles}}
mkdir -p scripts dotfiles
```

**Acceptance Criteria**:
- [ ] Directory structure matches plan.md lines 195-254
- [ ] `tree -L 3 -d` output shows all directories
- [ ] Ready for file creation

**Reference**: [plan.md lines 195-254](./plan.md#L195-L254)

---

### Task 0.2: Create Configuration Files

**Status**: ✅ Complete  
**Priority**: P0 (Prerequisite)  
**Est. Time**: 15 minutes  
**Dependencies**: Task 0.1

**Description**:
Set up TypeScript, Biome.js, and Vitest configurations.

**Files to Create**:
1. `package.json` - Node.js dependencies and scripts
2. `tsconfig.json` - TypeScript compiler config (strict mode)
3. `biome.json` - Linter and formatter rules
4. `vitest.config.ts` - Test runner with 80% coverage threshold

**Acceptance Criteria**:
- [ ] `npm install` completes successfully
- [ ] `npm run lint` executes without errors
- [ ] `npm test` runs (no tests yet, should pass)
- [ ] TypeScript compilation works (`npx tsc --noEmit`)

**Reference**: 
- package.json: [implementation-guide.md lines 29-65](./implementation-guide.md#L29-L65)
- tsconfig.json: [implementation-guide.md lines 71-92](./implementation-guide.md#L71-L92)
- biome.json: [implementation-guide.md lines 96-123](./implementation-guide.md#L96-L123)
- vitest.config.ts: [implementation-guide.md lines 127-150](./implementation-guide.md#L127-L150)

---

### Task 0.3: Create Wrapper Scripts

**Status**: ✅ Complete  
**Priority**: P0 (Prerequisite)  
**Est. Time**: 10 minutes  
**Dependencies**: Task 0.2

**Description**:
Create executable wrapper scripts that run the TypeScript CLI via npx tsx.

**Files to Create**:
1. `dotfiles` - Unix shell script
2. `dotfiles.ps1` - Windows PowerShell script

**Commands**:
```bash
# Create Unix wrapper
cat > dotfiles << 'EOF'
#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "$0" || echo "$0")")" && pwd)"
cd "$SCRIPT_DIR"
npx --yes tsx src/index.ts "$@"
EOF

chmod +x dotfiles
```

**Acceptance Criteria**:
- [ ] `dotfiles` script created and executable
- [ ] `dotfiles.ps1` script created
- [ ] `./dotfiles --help` fails with expected error (no src/index.ts yet)

**Reference**: [research.md lines 545-554](./research.md#L545-L554)

---

## Phase 1: Foundation (Layer 1)

**Goal**: Build type-safe foundation with zero external dependencies  
**Time**: 1 hour  
**Reference**: [implementation-sequence.md Lines 113-154](./implementation-sequence.md#L113-L154)

### Task 1.1: Implement Type Models

**Status**: ✅ Complete  
**Priority**: P1 (Foundation)  
**Est. Time**: 15 minutes  
**Dependencies**: Task 0.2

**Description**:
Define all TypeScript interfaces for configuration entities.

**File**: `src/models/config.ts`

**TDD Approach**:
1. **Write tests first**: `tests/unit/models/config.test.ts`
   - Test that interfaces compile correctly
   - Test type compatibility
2. **Implement**: Copy interfaces from data-model.md
3. **Verify**: Tests pass, TypeScript compiles

**Acceptance Criteria**:
- [ ] All interfaces defined (Tool, Script, DotfilesConfig, ConfigManifest, SyncState, Dotfile)
- [ ] Platform type exported
- [ ] Result types defined
- [ ] Tests pass
- [ ] JSDoc comments on all exports

**Reference**:
- Entity definitions: [data-model.md](./data-model.md)
- Test patterns: [implementation-guide.md lines 179-200](./implementation-guide.md#L179-L200)
- Implementation: [implementation-guide.md lines 202-303](./implementation-guide.md#L202-L303)

---

### Task 1.2: Implement Pipe Utility

**Status**: ✅ Complete  
**Priority**: P1 (Foundation)  
**Est. Time**: 10 minutes  
**Dependencies**: None

**Description**:
Implement functional composition utility for command registration.

**File**: `src/utils/pipe.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/utils/pipe.test.ts`
   - Test left-to-right composition
   - Test with single function
   - Test with empty input
2. **Implement**: Copy from research.md
3. **Verify**: All tests pass

**Acceptance Criteria**:
- [ ] `pipe()` function works with multiple functions
- [ ] Proper TypeScript generics for type safety
- [ ] Tests achieve 100% coverage
- [ ] JSDoc with usage examples

**Reference**:
- Pattern: [research.md lines 56-70](./research.md#L56-L70)
- Tests: [implementation-guide.md lines 399-418](./implementation-guide.md#L399-L418)

---

### Task 1.3: Implement Logger Utility

**Status**: ✅ Complete  
**Priority**: P1 (Foundation)  
**Est. Time**: 20 minutes  
**Dependencies**: Task 0.2 (chalk dependency)

**Description**:
Implement structured logger supporting human-readable and JSON output.

**File**: `src/utils/logger.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/utils/logger.test.ts`
   - Test human-readable mode (with emoji/colors)
   - Test JSON mode
   - Test quiet mode
   - Test verbose mode
2. **Implement**: Logger class with chalk
3. **Verify**: All output modes work

**Acceptance Criteria**:
- [ ] Supports success, error, warning, info, verbose levels
- [ ] Human-readable mode uses colors and emoji
- [ ] JSON mode outputs structured logs
- [ ] Quiet mode suppresses non-error output
- [ ] Tests pass with coverage > 90%

**Reference**:
- Output standards: [contracts/cli-commands.md lines 513-547](./contracts/cli-commands.md#L513-L547)
- Tests: [implementation-guide.md lines 334-369](./implementation-guide.md#L334-L369)
- Implementation: [implementation-guide.md lines 371-396](./implementation-guide.md#L371-L396)

---

### Task 1.4: Implement Platform Detection

**Status**: ✅ Complete  
**Priority**: P1 (Foundation)  
**Est. Time**: 15 minutes  
**Dependencies**: Task 1.1 (models/config.ts)

**Description**:
Implement platform detection and compatibility checking.

**File**: `src/utils/platform.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/utils/platform.test.ts`
   - Test detectPlatform() for macOS, Linux, Windows
   - Test isToolCompatible() for cross-platform and platform-specific
   - Test isScriptCompatible()
2. **Implement**: Platform detection functions
3. **Verify**: Tests pass on current platform

**Acceptance Criteria**:
- [ ] `detectPlatform()` correctly identifies OS
- [ ] `isToolCompatible()` respects platform constraints
- [ ] `isScriptCompatible()` respects platform constraints
- [ ] `getOSVersion()` returns version string
- [ ] `getMachineId()` returns hostname

**Reference**:
- Pattern: [research.md lines 329-361](./research.md#L329-L361)
- Tests: [implementation-guide.md lines 422-485](./implementation-guide.md#L422-L485)

**Checkpoint**: ✅ Layer 1 complete - Run `npm test -- tests/unit/{models,utils}` → All GREEN

---

## Phase 2: Validation (Layer 2)

**Goal**: Implement schema validation with Zod  
**Time**: 30 minutes  
**Reference**: [implementation-sequence.md Lines 156-175](./implementation-sequence.md#L156-L175)

### Task 2.1: Implement Zod Schemas

**Status**: ⏳ Pending  
**Priority**: P1 (Foundation)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 1.1 (models/config.ts)

**Description**:
Implement complete YAML validation schemas with Zod, including helper functions.

**File**: `src/schemas/manifest.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/schemas/manifest.test.ts`
   - Test valid tool schema
   - Test invalid tool (bad name, missing install, etc.)
   - Test duplicate tool names detection
   - Test inferUninstallCommand() patterns
   - Test getUninstallCommand() with explicit and inferred
   - Test platform consistency validation
2. **Implement**: Copy from contracts/yaml-schema.ts
3. **Verify**: All validation rules work

**Acceptance Criteria**:
- [ ] All Zod schemas defined (Tool, Script, DotfilesConfig, ConfigManifest)
- [ ] Uniqueness validation (tool names, script names)
- [ ] Platform consistency validation
- [ ] Version format validation (semver or "latest")
- [ ] Path safety validation (no ../ traversal)
- [ ] `inferUninstallCommand()` handles brew, apt, npm, etc.
- [ ] `getUninstallCommand()` prefers explicit, falls back to inferred
- [ ] Tests achieve > 95% coverage
- [ ] EXAMPLE_CONFIG validates successfully

**Reference**:
- Schema definitions: [contracts/yaml-schema.ts](./contracts/yaml-schema.ts) - **Copy this file**
- Tests: [implementation-guide.md lines 491-560](./implementation-guide.md#L491-L560)
- Validation rules: [data-model.md lines 615-714](./data-model.md#L615-L714)

**Checkpoint**: ✅ Layer 2 complete - Config validation works end-to-end

---

## Phase 3: Low-Level Utilities (Layer 3)

**Goal**: Implement command execution, git operations, and user prompts  
**Time**: 1.5 hours  
**Reference**: [implementation-sequence.md Lines 177-228](./implementation-sequence.md#L177-L228)

### Task 3.1: Implement Command Execution Utility

**Status**: ⏳ Pending  
**Priority**: P2 (Core Utility)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 1.3 (logger.ts)

**Description**:
Wrapper around execa for cross-platform command execution with error handling.

**File**: `src/utils/exec.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/utils/exec.test.ts`
   - Test successful command execution
   - Test command failure with error handling
   - Test dry-run mode (no actual execution)
   - Test timeout handling
2. **Implement**: Command execution with execa
3. **Verify**: Tests pass, mocking works

**Acceptance Criteria**:
- [ ] `executeCommand()` runs shell commands via execa
- [ ] Dry-run mode skips execution and logs intent
- [ ] Timeout handling (5 min default for installs)
- [ ] Error messages include stdout/stderr
- [ ] Supports both `sh -c` for Unix and PowerShell for Windows

**Reference**: [research.md lines 351-388](./research.md#L351-L388)

---

### Task 3.2: Implement Git Operations Utility

**Status**: ⏳ Pending  
**Priority**: P2 (Core Utility)  
**Est. Time**: 20 minutes  
**Dependencies**: Task 3.1 (exec.ts)

**Description**:
Git wrapper for pull, status, and other repository operations.

**File**: `src/utils/git.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/utils/git.test.ts`
   - Mock git commands
   - Test git pull
   - Test git status parsing
2. **Implement**: Git operations via execa
3. **Verify**: Tests pass

**Acceptance Criteria**:
- [ ] `gitPull()` updates repository
- [ ] `gitStatus()` returns clean/dirty state
- [ ] Error handling for git failures

**Reference**: [implementation-sequence.md lines 198-228](./implementation-sequence.md#L198-L228)

---

### Task 3.3: Implement User Prompt Utility

**Status**: ⏳ Pending  
**Priority**: P2 (Core Utility)  
**Est. Time**: 20 minutes  
**Dependencies**: Task 1.3 (logger.ts)

**Description**:
Interactive prompt helpers using inquirer.

**File**: `src/utils/prompt.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/utils/prompt.test.ts`
   - Mock inquirer
   - Test confirmation prompts
   - Test select option prompts
2. **Implement**: Prompt wrappers
3. **Verify**: Tests pass

**Acceptance Criteria**:
- [ ] `confirmOperation()` asks yes/no
- [ ] `selectOption()` provides list selection
- [ ] Proper TypeScript types for options

**Reference**: [implementation-sequence.md lines 213-228](./implementation-sequence.md#L213-L228)

**Checkpoint**: ✅ Layer 3 complete - All utilities tested

---

## Phase 4: Core Managers (Layer 4)

**Goal**: Implement business logic for config, tools, dotfiles, scripts  
**Time**: 2.5 hours  
**Reference**: [implementation-sequence.md Lines 230-310](./implementation-sequence.md#L230-L310)

### Task 4.1: Implement Config Manager

**Status**: ⏳ Pending  
**Priority**: P1 (Critical Path)  
**Est. Time**: 45 minutes  
**Dependencies**: Task 2.1 (schemas/manifest.ts)

**Description**:
YAML configuration loading, validation, and saving.

**File**: `src/core/config.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/core/config.test.ts`
   - Test loadConfig() with valid YAML
   - Test loadConfig() with invalid YAML (should throw)
   - Test loadConfig() with schema validation failure
   - Test duplicate detection (tools and scripts)
   - Test saveConfig() preserves formatting
   - Test validateConfig() returns errors
2. **Implement**: Config manager with js-yaml + Zod
3. **Verify**: All tests GREEN

**Acceptance Criteria**:
- [ ] `loadConfig()` loads and validates YAML
- [ ] `saveConfig()` writes formatted YAML
- [ ] `validateConfig()` returns validation errors
- [ ] `getConfigPath()` returns default path
- [ ] Zod validation errors are user-friendly
- [ ] Tests coverage > 90%

**Reference**:
- Pattern: [research.md lines 229-245](./research.md#L229-L245)
- Tests: [implementation-guide.md lines 505-560](./implementation-guide.md#L505-L560)
- Implementation: [implementation-guide.md lines 562-633](./implementation-guide.md#L562-L633)

---

### Task 4.2: Implement Tool Manager

**Status**: ⏳ Pending  
**Priority**: P1 (Critical Path)  
**Est. Time**: 1 hour  
**Dependencies**: Task 3.1 (exec.ts), Task 2.1 (schemas)

**Description**:
Tool installation, version detection, and uninstallation logic.

**File**: `src/core/tool-manager.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/core/tool-manager.test.ts`
   - Mock execa for version checks
   - Test getInstalledVersion() success and failure
   - Test shouldUpdate() logic (semver comparison)
   - Test installTool() execution
   - Test uninstallTool() with explicit and inferred commands
   - Test checkAllTools() parallel execution
   - Test dry-run mode
2. **Implement**: Tool manager with version detection
3. **Verify**: Tests GREEN, mocks work correctly

**Acceptance Criteria**:
- [ ] `getInstalledVersion()` executes version check command
- [ ] Version parsing handles "v18.16.0" and "18.16.0" formats
- [ ] `shouldUpdate()` uses semver comparison when valid
- [ ] `installTool()` executes install command with timeout
- [ ] `uninstallTool()` uses explicit or inferred command
- [ ] `checkAllTools()` parallelizes version checks (< 5 sec total)
- [ ] Error handling for installation failures
- [ ] Dry-run mode supported
- [ ] Tests coverage > 85%

**Reference**:
- Pattern: [research.md lines 567-639](./research.md#L567-L639)
- Uninstall strategy: [research.md lines 857-931](./research.md#L857-L931)
- Tests: [implementation-guide.md lines 641-722](./implementation-guide.md#L641-L722)

---

### Task 4.3: Implement Dotfile Manager (STOW Wrapper)

**Status**: ⏳ Pending  
**Priority**: P1 (Critical Path)  
**Est. Time**: 45 minutes  
**Dependencies**: Task 3.1 (exec.ts)

**Description**:
Symlink management using GNU Stow.

**File**: `src/core/dotfile-manager.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/core/dotfile-manager.test.ts`
   - Mock stow command execution
   - Test linkDotfiles() calls stow correctly
   - Test unlinkDotfiles() calls stow --delete
   - Test checkDotfileConflicts() with stow --simulate
   - Test backupFile() creates .bak files
2. **Implement**: STOW wrapper functions
3. **Verify**: Tests GREEN

**Acceptance Criteria**:
- [ ] `linkDotfiles()` executes `stow` with correct args
- [ ] `unlinkDotfiles()` removes symlinks
- [ ] `checkDotfileConflicts()` detects existing files
- [ ] `backupFile()` creates backups before replacement
- [ ] Dry-run mode supported
- [ ] Error handling for STOW failures

**Reference**:
- STOW pattern: [research.md lines 202-291](./research.md#L202-L291)
- Directory structure: [research.md lines 240-246](./research.md#L240-L246)

---

### Task 4.4: Implement Script Manager

**Status**: ⏳ Pending  
**Priority**: P2 (Core Feature)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 3.1 (exec.ts)

**Description**:
Script deployment - copy files and set permissions.

**File**: `src/core/script-manager.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/core/script-manager.test.ts`
   - Test deployScript() copies file
   - Test executable permission setting
   - Test dry-run mode
   - Test directory creation for target
2. **Implement**: File copy + chmod logic
3. **Verify**: Tests GREEN

**Acceptance Criteria**:
- [ ] `deployScript()` copies source to target
- [ ] Sets executable permission if requested
- [ ] Creates target directory if needed
- [ ] Handles ~ expansion for home directory
- [ ] Dry-run mode supported

**Reference**: [implementation-sequence.md lines 291-310](./implementation-sequence.md#L291-L310)

**Checkpoint**: ✅ Layer 4 complete - All managers work independently

---

## Phase 5: Orchestration (Layer 5)

**Goal**: Implement sync orchestrator with resume capability  
**Time**: 1.5 hours  
**Reference**: [implementation-sequence.md Lines 312-350](./implementation-sequence.md#L312-L350)

### Task 5.1: Implement Sync Engine

**Status**: ⏳ Pending  
**Priority**: P0 (Critical - Orchestrates everything)  
**Est. Time**: 1.5 hours  
**Dependencies**: Tasks 4.1, 4.2, 4.3, 4.4 (all managers)

**Description**:
Orchestrate sync operations with resume capability for interrupted syncs.

**File**: `src/core/sync-engine.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/core/sync-engine.test.ts`
   - Test sync() completes full workflow
   - Test resume capability (load existing state)
   - Test state file creation and cleanup
   - Test tools-only, dotfiles-only, scripts-only modes
   - Test failure handling and summary
2. **Implement**: SyncEngine class
3. **Verify**: Tests GREEN, resume works

**Acceptance Criteria**:
- [ ] `sync()` orchestrates tools, dotfiles, and scripts
- [ ] Loads or creates SyncState for resume capability
- [ ] Skips completed items if resuming
- [ ] Continues on tool installation failures (doesn't halt sync)
- [ ] Provides summary of succeeded/failed operations
- [ ] Cleans up state file on successful completion
- [ ] Saves state file on interruption
- [ ] Supports --tools-only, --dotfiles-only, --scripts-only
- [ ] Parallel tool version checking (< 5 sec total)
- [ ] Dry-run mode supported
- [ ] Returns SyncResult with all statistics

**Reference**:
- Pattern: [research.md lines 585-641](./research.md#L585-L641)
- SyncState (simplified): [data-model.md lines 488-554](./data-model.md#L488-L554)
- Resume logic: [implementation-sequence.md lines 312-350](./implementation-sequence.md#L312-L350)

**Checkpoint**: ✅ Layer 5 complete - Full sync workflow functional

---

## Phase 6: CLI Commands (Layer 6)

**Goal**: Implement command registrations with Commander.js  
**Time**: 4 hours  
**Reference**: [implementation-sequence.md Lines 352-438](./implementation-sequence.md#L352-L438)

### Task 6.1: Implement Sync Command

**Status**: ⏳ Pending  
**Priority**: P0 (Critical - Main user workflow)  
**Est. Time**: 45 minutes  
**Dependencies**: Task 5.1 (sync-engine.ts)

**Description**:
Register sync command with all options and output formatting.

**File**: `src/commands/sync.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/commands/sync.test.ts`
   - Test command registration (options present)
   - Mock sync engine and verify call
   - Test human-readable output
   - Test JSON output
   - Test error handling and exit codes
2. **Implement**: registerSync() function
3. **Verify**: Command works via `./dotfiles sync --help`

**Acceptance Criteria**:
- [ ] `registerSync()` returns Command instance
- [ ] Options: --dry-run, --json, --tools-only, --dotfiles-only, --scripts-only
- [ ] Calls SyncEngine.sync() with options
- [ ] Human-readable output shows summary
- [ ] JSON output matches contract
- [ ] Exit code 0 on success, 2 on error
- [ ] `dotfiles sync --help` shows correct info

**Reference**:
- Contract: [contracts/cli-commands.md lines 118-235](./contracts/cli-commands.md#L118-L235)
- Pattern: [implementation-sequence.md lines 365-412](./implementation-sequence.md#L365-L412)
- User Story: [spec.md User Stories 2, 3, 5](./spec.md)

---

### Task 6.2: Implement Tool Command (add, remove, list)

**Status**: ⏳ Pending  
**Priority**: P1 (Core Feature)  
**Est. Time**: 1.5 hours  
**Dependencies**: Task 4.2 (tool-manager.ts), Task 4.1 (config.ts)

**Description**:
Register tool subcommands: add (with interactive prompts), remove (with optional uninstall), list (with status).

**File**: `src/commands/tool.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/commands/tool.test.ts`
   - Test tool add with explicit options
   - Test tool add with interactive prompts (mock inquirer)
   - Test tool add duplicate detection
   - Test tool remove from config
   - Test tool remove with --uninstall flag
   - Test tool list output
2. **Implement**: registerTool() with 3 subcommands
3. **Verify**: All subcommands work

**Acceptance Criteria**:
- [ ] `tool add <name>` registers tool with interactive prompts
- [ ] `tool add` supports non-interactive mode (all options via flags)
- [ ] `tool add` checks for duplicate names before adding
- [ ] `tool add` validates and saves to config.yaml
- [ ] `tool remove <name>` removes from config
- [ ] `tool remove --uninstall` prompts for confirmation then uninstalls
- [ ] `tool list` shows all tools
- [ ] `tool list --status` shows installation status
- [ ] Error messages follow template (contracts/cli-commands.md)

**Reference**:
- Contract: [contracts/cli-commands.md lines 237-368](./contracts/cli-commands.md#L237-L368)
- Interactive prompts: [contracts/cli-commands.md lines 263-285](./contracts/cli-commands.md#L263-L285)
- User Stories: [spec.md User Story 2, 4](./spec.md)

---

### Task 6.3: Implement Dotfile Command (link, unlink, list)

**Status**: ⏳ Pending  
**Priority**: P1 (Core Feature)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 4.3 (dotfile-manager.ts)

**Description**:
Register dotfile subcommands for individual file management.

**File**: `src/commands/dotfile.ts`

**TDD Approach**:
1. **Write tests**: Test each subcommand
2. **Implement**: registerDotfile() function
3. **Verify**: Commands work

**Acceptance Criteria**:
- [ ] `dotfile link <file>` creates symlink
- [ ] `dotfile link` handles conflicts (backup, merge, skip)
- [ ] `dotfile unlink <file>` removes symlink
- [ ] `dotfile list` shows status of all dotfiles

**Reference**: [contracts/cli-commands.md lines 370-451](./contracts/cli-commands.md#L370-L451)

---

### Task 6.4: Implement Script Command (add, remove, list)

**Status**: ⏳ Pending  
**Priority**: P2 (Core Feature)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 4.4 (script-manager.ts)

**Description**:
Register script subcommands for script management.

**File**: `src/commands/script.ts`

**Acceptance Criteria**:
- [ ] `script add <name>` with --source, --target options
- [ ] `script remove <name>` removes from config
- [ ] `script list` shows all scripts with status

**Reference**: [contracts/cli-commands.md lines 453-507](./contracts/cli-commands.md#L453-L507)

---

### Task 6.5: Implement Status Command

**Status**: ⏳ Pending  
**Priority**: P2 (User Feature)  
**Est. Time**: 20 minutes  
**Dependencies**: Task 4.1 (config.ts), Task 3.2 (git.ts)

**Description**:
Display current configuration and sync status.

**File**: `src/commands/status.ts`

**Acceptance Criteria**:
- [ ] Shows machine info (platform, OS version)
- [ ] Shows repository status (clean, up-to-date)
- [ ] Shows tool/dotfile/script counts
- [ ] JSON output supported

**Reference**: [contracts/cli-commands.md lines 509-537](./contracts/cli-commands.md#L509-L537)

---

### Task 6.6: Implement Config Command (validate, edit)

**Status**: ⏳ Pending  
**Priority**: P2 (User Feature)  
**Est. Time**: 20 minutes  
**Dependencies**: Task 4.1 (config.ts)

**Description**:
Config validation and editing commands.

**File**: `src/commands/config.ts`

**Acceptance Criteria**:
- [ ] `config validate` checks YAML and schema
- [ ] `config validate` shows clear error messages with line numbers
- [ ] `config edit` opens editor (respects $EDITOR)

**Reference**: [contracts/cli-commands.md lines 539-586](./contracts/cli-commands.md#L539-L586)

---

### Task 6.7: Implement Bootstrap Command

**Status**: ⏳ Pending  
**Priority**: P1 (Critical - First-run experience)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 5.1 (sync-engine.ts)

**Description**:
Bootstrap CLI on fresh machine - clone repo, install deps, run sync.

**File**: `src/commands/bootstrap.ts`

**Acceptance Criteria**:
- [ ] Checks prerequisites (git, node)
- [ ] Clones repository
- [ ] Installs dependencies
- [ ] Runs initial sync
- [ ] Handles existing installation

**Reference**: [contracts/cli-commands.md lines 47-116](./contracts/cli-commands.md#L47-L116)

**Note**: This is primarily orchestrating bootstrap-unix.sh script

---

### Task 6.8: Export All Commands

**Status**: ⏳ Pending  
**Priority**: P1 (Required for entry point)  
**Est. Time**: 5 minutes  
**Dependencies**: Tasks 6.1-6.7

**Description**:
Create command exports file.

**File**: `src/commands/index.ts`

**Code**:
```typescript
export { registerBootstrap } from './bootstrap';
export { registerSync } from './sync';
export { registerTool } from './tool';
export { registerDotfile } from './dotfile';
export { registerScript } from './script';
export { registerStatus } from './status';
export { registerConfig } from './config';
```

**Acceptance Criteria**:
- [ ] All command registrations exported
- [ ] TypeScript compilation succeeds
- [ ] No circular dependencies

**Reference**: [research.md lines 100-110](./research.md#L100-L110)

**Checkpoint**: ✅ Layer 6 complete - All commands registered

---

## Phase 7: Entry Point (Layer 7)

**Goal**: Wire up CLI with functional composition  
**Time**: 30 minutes

### Task 7.1: Implement CLI Entry Point

**Status**: ⏳ Pending  
**Priority**: P0 (Critical - Enables CLI)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 6.8 (commands/index.ts), Task 1.2 (pipe.ts)

**Description**:
Create main CLI entry point using functional composition pattern.

**File**: `src/index.ts`

**TDD Approach**:
1. **Write tests**: `tests/unit/index.test.ts`
   - Test program has all commands registered
   - Test --help output
   - Test --version output
2. **Implement**: Exactly as designed in research.md
3. **Verify**: `./dotfiles --help` shows all commands

**Code** (Copy verbatim from research.md):
```typescript
import { Command } from 'commander';
import { version } from '../package.json';
import * as commands from './commands';
import { pipe } from './utils/pipe';

const program = new Command();
program
  .name('dotfiles')
  .description('Manage development environment across machines')
  .version(version);

const configuredProgram = pipe(
  commands.registerBootstrap,
  commands.registerSync,
  commands.registerTool,
  commands.registerDotfile,
  commands.registerScript,
  commands.registerStatus,
  commands.registerConfig,
)(program);

configuredProgram.parse();
```

**Acceptance Criteria**:
- [ ] All 7 commands registered
- [ ] `./dotfiles --help` shows all commands
- [ ] `./dotfiles --version` shows version from package.json
- [ ] `./dotfiles sync --help` shows sync options
- [ ] Functional composition works correctly

**Reference**: [research.md lines 28-54](./research.md#L28-L54)

**Checkpoint**: ✅ Layer 7 complete - CLI is fully functional!

---

## Phase 8: Bootstrap Scripts (Layer 8)

**Goal**: Create platform-specific bootstrap scripts  
**Time**: 2 hours

### Task 8.1: Implement Unix Bootstrap Script

**Status**: ⏳ Pending  
**Priority**: P1 (Critical - Onboarding)  
**Est. Time**: 1 hour  
**Dependencies**: Layer 7 complete (functional CLI)

**Description**:
Bash script for macOS/Linux to bootstrap dotfiles CLI on fresh machine.

**File**: `scripts/bootstrap-unix.sh`

**Implementation**:
Copy complete script from research.md lines 476-577 (already fully designed).

**Testing**:
1. Test on fresh Ubuntu VM/container
2. Test on macOS
3. Test with existing installation
4. Test git authentication failures

**Acceptance Criteria**:
- [ ] Checks for git, Node.js
- [ ] Installs Node.js if missing (platform-specific)
- [ ] Handles git authentication errors with clear messages
- [ ] Clones repository or updates if exists
- [ ] Runs `npm install` locally
- [ ] Creates wrapper script and makes executable
- [ ] Creates symlink to ~/bin/dotfiles
- [ ] Runs initial sync
- [ ] Works on macOS and Linux

**Reference**:
- Complete script: [research.md lines 476-577](./research.md#L476-L577)
- Git auth handling: [research.md lines 476-496](./research.md#L476-L496)
- Bootstrap contract: [contracts/cli-commands.md lines 47-116](./contracts/cli-commands.md#L47-L116)
- User Story: [spec.md User Story 1](./spec.md#L22-L34)

---

### Task 8.2: Implement Windows Bootstrap Script

**Status**: ⏳ Pending  
**Priority**: P2 (Cross-platform support)  
**Est. Time**: 1 hour  
**Dependencies**: Task 8.1 (Unix bootstrap for reference)

**Description**:
PowerShell script for Windows to bootstrap dotfiles CLI.

**File**: `scripts/bootstrap-windows.ps1`

**Implementation**:
Copy from research.md lines 579-652.

**Testing**:
1. Test on Windows 10/11
2. Test on WSL
3. Test PATH modification

**Acceptance Criteria**:
- [ ] Checks for git, Node.js
- [ ] Handles git authentication errors
- [ ] Clones repository
- [ ] Runs `npm install` locally
- [ ] Creates wrapper script (dotfiles.ps1)
- [ ] Adds to PATH
- [ ] Runs initial sync

**Reference**: [research.md lines 579-652](./research.md#L579-L652)

**Checkpoint**: ✅ Layer 8 complete - Bootstrap works on all platforms

---

## Phase 9: Integration Tests (Layer 9)

**Goal**: Validate user stories with end-to-end tests  
**Time**: 3 hours  
**Reference**: [spec.md User Scenarios](./spec.md#L20-L102)

### Task 9.1: Bootstrap Workflow Test

**Status**: ⏳ Pending  
**Priority**: P0 (Critical Path Validation)  
**Est. Time**: 45 minutes  
**Dependencies**: Task 8.1 (bootstrap script)

**Description**:
Integration test for User Story 1 - Bootstrap Development Environment.

**File**: `tests/integration/bootstrap.test.ts`

**Test Scenarios** (from spec.md):
1. Bootstrap CLI on fresh machine → CLI installed and ready
2. Bootstrap with existing partial config → Preserves existing, prompts for conflicts
3. Run initial sync after bootstrap → All tools/dotfiles/scripts installed

**Acceptance Criteria**:
- [ ] All 3 acceptance scenarios from spec.md User Story 1 pass
- [ ] Tests run in isolated environment (Docker container or temp dir)
- [ ] Bootstrap script executable and functional
- [ ] Can run sync immediately after bootstrap

**Reference**: [spec.md User Story 1 lines 22-34](./spec.md#L22-L34)

---

### Task 9.2: Tool Lifecycle Test

**Status**: ⏳ Pending  
**Priority**: P1 (Core Workflow)  
**Est. Time**: 45 minutes  
**Dependencies**: Task 6.2 (tool command)

**Description**:
Integration test for User Story 2 - Add New Tool and Sync Across Machines.

**File**: `tests/integration/tool-lifecycle.test.ts`

**Test Scenarios** (from spec.md):
1. Onboard tool with version → Registered in config with install command and version
2. Push and sync on another machine → Exact version installed
3. Tool with "latest" → Most recent version installed
4. Tool already installed with matching version → Skipped

**Acceptance Criteria**:
- [ ] All 4 acceptance scenarios from spec.md User Story 2 pass
- [ ] Mock package managers for testing
- [ ] Version detection works
- [ ] Config.yaml updated correctly

**Reference**: [spec.md User Story 2 lines 38-52](./spec.md#L38-L52)

---

### Task 9.3: Dotfile Sync Test

**Status**: ⏳ Pending  
**Priority**: P1 (Core Workflow)  
**Est. Time**: 45 minutes  
**Dependencies**: Task 6.3 (dotfile command)

**Description**:
Integration test for User Story 3 - Update Dotfiles and Propagate Changes.

**File**: `tests/integration/dotfile-sync.test.ts`

**Test Scenarios** (from spec.md):
1. Sync creates symlinks from repo to home directory
2. Modify dotfile in home directory → Changes reflected in repo (same file)
3. Pull updates → Symlinked files automatically updated
4. Existing dotfile → Prompted to backup/merge/skip

**Acceptance Criteria**:
- [ ] All 4 acceptance scenarios from spec.md User Story 3 pass
- [ ] Symlinks created correctly via STOW
- [ ] Conflict resolution works
- [ ] Backup functionality tested

**Reference**: [spec.md User Story 3 lines 55-69](./spec.md#L55-L69)

---

### Task 9.4: Tool Removal Test

**Status**: ⏳ Pending  
**Priority**: P2 (Maintenance Workflow)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 6.2 (tool command)

**Description**:
Integration test for User Story 4 - Remove Deprecated Tool Across Machines.

**File**: `tests/integration/tool-removal.test.ts`

**Test Scenarios** (from spec.md):
1. Offboard tool → Removed from config
2. Sync on another machine → Notified tool no longer managed
3. Optional uninstall → Tool removed and configs cleaned

**Acceptance Criteria**:
- [ ] All 3 acceptance scenarios from spec.md User Story 4 pass
- [ ] Uninstall command inference tested
- [ ] Explicit uninstall command tested

**Reference**: [spec.md User Story 4 lines 72-85](./spec.md#L72-L85)

---

### Task 9.5: Script Management Test

**Status**: ⏳ Pending  
**Priority**: P2 (Additional Feature)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 6.4 (script command)

**Description**:
Integration test for User Story 5 - Define and Share Custom Scripts.

**File**: `tests/integration/script-management.test.ts`

**Test Scenarios** (from spec.md):
1. Add script to repo → Tracked in config
2. Sync to another machine → Script copied and made executable
3. Modify script → Updated version deployed on sync

**Acceptance Criteria**:
- [ ] All 3 acceptance scenarios from spec.md User Story 5 pass
- [ ] Script deployment works
- [ ] Executable permissions set correctly

**Reference**: [spec.md User Story 5 lines 88-101](./spec.md#L88-L101)

**Checkpoint**: ✅ Layer 9 complete - All user stories validated

---

## Phase 10: Documentation (Layer 10)

**Goal**: Create example configurations and documentation  
**Time**: 2 hours

### Task 10.1: Create Example Configuration

**Status**: ⏳ Pending  
**Priority**: P2 (User Experience)  
**Est. Time**: 30 minutes  
**Dependencies**: Task 2.1 (schemas working)

**Description**:
Create example config.yaml demonstrating all features.

**File**: `config.yaml`

**Content**:
- Convert EXAMPLE_CONFIG from yaml-schema.ts to YAML
- Include examples of all tool types (with/without version, platform-specific)
- Include dotfiles configuration
- Include scripts
- Add helpful comments

**Acceptance Criteria**:
- [ ] config.yaml validates successfully
- [ ] Includes examples of all features
- [ ] Well-commented for users
- [ ] Can be used as template

**Reference**: [contracts/yaml-schema.ts EXAMPLE_CONFIG](./contracts/yaml-schema.ts#L496-L556)

---

### Task 10.2: Create Example Dotfiles

**Status**: ⏳ Pending  
**Priority**: P2 (User Experience)  
**Est. Time**: 30 minutes  
**Dependencies**: None

**Description**:
Create sample dotfiles for testing and documentation.

**Files**:
- `dotfiles/.bashrc` - Sample shell configuration
- `dotfiles/.vimrc` - Sample vim configuration  
- `dotfiles/.gitconfig` - Sample git configuration

**Acceptance Criteria**:
- [ ] Dotfiles are functional examples
- [ ] Include helpful comments
- [ ] Can be linked via STOW successfully

---

### Task 10.3: Create README

**Status**: ⏳ Pending  
**Priority**: P1 (Critical - User Documentation)  
**Est. Time**: 1 hour  
**Dependencies**: All previous tasks (CLI fully functional)

**Description**:
Create comprehensive README adapted from quickstart.md.

**File**: `README.md`

**Sections**:
1. Overview
2. Quick Start
3. Installation (bootstrap instructions)
4. Usage (command examples)
5. Configuration (YAML reference)
6. Troubleshooting
7. Contributing
8. License

**Acceptance Criteria**:
- [ ] Bootstrap instructions for all platforms
- [ ] Usage examples for all commands
- [ ] Links to additional documentation
- [ ] Troubleshooting section with common issues

**Reference**: Adapt from [quickstart.md](./quickstart.md)

**Checkpoint**: ✅ Layer 10 complete - Documentation ready for users

---

## Task Dependency Graph

```
0.1 (Dirs) → 0.2 (Configs) → 0.3 (Wrappers)
                ↓
1.1 (Types) → 1.2 (Pipe) → 1.3 (Logger) → 1.4 (Platform)
                ↓
2.1 (Schemas)
                ↓
3.1 (Exec) → 3.2 (Git), 3.3 (Prompt)
                ↓
4.1 (Config), 4.2 (ToolMgr), 4.3 (DotfileMgr), 4.4 (ScriptMgr)
                ↓
5.1 (SyncEngine)
                ↓
6.1 (Sync), 6.2 (Tool), 6.3 (Dotfile), 6.4 (Script), 6.5 (Status), 6.6 (Config), 6.7 (Bootstrap)
                ↓
6.8 (Command Exports)
                ↓
7.1 (Index.ts)
                ↓
8.1 (Bootstrap Unix), 8.2 (Bootstrap Windows)
                ↓
9.1-9.5 (Integration Tests)
                ↓
10.1-10.3 (Documentation)
```

---

## Priority Legend

| Priority | Meaning | When to Build |
|----------|---------|---------------|
| P0 | Critical Path | Must build first, blocks other work |
| P1 | Core Feature | Build immediately after P0 |
| P2 | Important Feature | Build after core is stable |
| P3 | Nice to Have | Build if time permits |

---

## Success Metrics

Track progress against Success Criteria from spec.md:

| Success Criterion | How to Verify | Task(s) |
|-------------------|---------------|---------|
| SC-001: Bootstrap < 15 min | Time bootstrap script on fresh VM | 8.1, 9.1 |
| SC-002: Tool workflow ≤ 3 commands | Run tool add, push, sync manually | 6.2, 9.2 |
| SC-003: 90% sync success | Run sync 10 times, should succeed 9+ | 9.2, 9.3, 9.5 |
| SC-004: Dry-run preview | Run with --dry-run, verify no changes | 6.1 |
| SC-005: 80% time reduction | Compare manual vs CLI time (subjective) | All |
| SC-006: Conflict resolution < 2 min | Time conflict resolution workflow | 9.3 |
| SC-007: Human-readable config | Review config.yaml with users | 10.1 |

---

## Test Coverage Targets

| Module | Target Coverage | Why |
|--------|----------------|-----|
| schemas/manifest.ts | 100% | Critical validation logic |
| core/config.ts | 95% | Config loading/saving is critical |
| core/tool-manager.ts | 90% | Complex version logic |
| core/sync-engine.ts | 85% | Orchestration (some edge cases hard to test) |
| commands/*.ts | 80% | Command registration (simple wrappers) |
| utils/*.ts | 90% | Reusable utilities |

**Overall Target**: 85% (exceeds Constitution requirement of 80%)

---

## Risk Mitigation

| Risk | Mitigation | Task |
|------|-----------|------|
| STOW not available | Test bootstrap on systems without STOW | 8.1 |
| Version parsing failures | Comprehensive tests for version formats | 4.2 |
| Platform-specific command differences | Test on real macOS/Linux/Windows | 9.1-9.5 |
| Git authentication failures | Test bootstrap without credentials | 8.1 |
| Symlink conflicts | Test conflict resolution workflows | 9.3 |

---

## Development Workflow

For each task:

1. **Check dependencies** - Ensure prerequisite tasks are complete
2. **Read references** - Review linked design documents
3. **Write tests first** (TDD - Constitution III)
   - Unit tests for the module
   - Run `npm test <file>.test.ts` → Should be RED
4. **Implement minimal code** to pass tests
   - Copy patterns from research.md/implementation-guide.md
   - Run tests → Should be GREEN
5. **Refactor** while keeping tests green
   - Add JSDoc comments
   - Improve naming and structure
6. **Verify quality**
   - Run `npm run test:coverage` → Check coverage
   - Run `npm run lint:fix` → Fix any issues
   - Run `npm run type-check` → Verify TypeScript
7. **Check off task** in this file
8. **Commit** with message: "feat: <task description>"

---

## Quick Commands Reference

```bash
# Run all tests
npm test

# Run specific test file
npm test tool-manager.test.ts

# Watch mode for TDD
npm run test:watch

# Coverage report
npm run test:coverage

# Lint and fix
npm run lint:fix

# Type check
npx tsc --noEmit

# Try CLI locally
./dotfiles --help
./dotfiles sync --dry-run
```

---

## Estimated Timeline

**Assuming focused work (4-hour blocks)**:

| Day | Hours | Tasks | Milestone |
|-----|-------|-------|-----------|
| Day 1 (AM) | 4h | 0.1-1.4, 2.1 | Foundation complete |
| Day 1 (PM) | 4h | 3.1-4.2 | Core managers started |
| Day 2 (AM) | 4h | 4.3-5.1 | Orchestration complete |
| Day 2 (PM) | 4h | 6.1-6.6 | Most commands done |
| Day 3 (AM) | 3h | 6.7-7.1, 8.1-8.2 | CLI functional, bootstrap ready |

**Remaining** (can be done async):
- Day 3 (PM): Integration tests (9.1-9.5)
- Day 4: Documentation (10.1-10.3) + polish

**Minimum Viable**: End of Day 2 PM (CLI works, can sync)  
**Production Ready**: End of Day 3 PM (all tests pass)  
**Polished**: End of Day 4 (documentation complete)

---

## Constitutional Compliance Per Task

Every task must verify:

- [ ] **Test-First** (Constitution III): Tests written before implementation
- [ ] **Quality** (Constitution I): Linting passes, JSDoc complete
- [ ] **Coverage** (Quality Gates): ≥ 80% coverage for module
- [ ] **Performance** (Constitution VI): Meets performance targets
- [ ] **UX** (Constitution II): Error messages follow templates
- [ ] **Resilience** (Constitution V): Error paths tested

**No task is "done" until all checkboxes pass.**

---

## Next Steps

1. **Start implementation**: Begin with Task 0.1
2. **Follow sequence**: Work through phases sequentially
3. **Track progress**: Check off tasks as completed
4. **Run tests frequently**: `npm test` after each module
5. **Reference guides**: Use implementation-sequence.md for detailed patterns

**Primary Reference**: [implementation-sequence.md](./implementation-sequence.md) ⭐

---

**Total Tasks**: 35  
**Estimated Time**: 19 hours  
**Approach**: Test-Driven Development  
**Ready to Build**: ✅ YES

Start with Task 0.1 and work sequentially. The dependency graph ensures you never build something before its prerequisites are ready!


