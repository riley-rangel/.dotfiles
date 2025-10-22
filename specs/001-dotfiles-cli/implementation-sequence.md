# Implementation Sequence: Dotfiles CLI

**Purpose**: Complete module-by-module implementation roadmap with dependencies and cross-references  
**Date**: October 19, 2025  
**Approach**: Bottom-up TDD with clear dependency ordering

---

## Implementation Dependency Graph

```
Layer 0: Setup
  └─> package.json, tsconfig.json, biome.json, vitest.config.ts
  
Layer 1: Foundation (No dependencies)
  ├─> models/config.ts        [Types only, no runtime dependencies]
  ├─> utils/pipe.ts           [Pure function utility]
  └─> utils/logger.ts         [Chalk only]

Layer 2: Validation & Platform
  ├─> schemas/manifest.ts     [Depends on: models/config.ts, zod]
  └─> utils/platform.ts       [Depends on: models/config.ts]

Layer 3: Low-Level Utilities
  ├─> utils/exec.ts           [Depends on: execa, utils/logger.ts]
  ├─> utils/git.ts            [Depends on: execa, utils/logger.ts]
  └─> utils/prompt.ts         [Depends on: inquirer, utils/logger.ts]

Layer 4: Core Managers
  ├─> core/config.ts          [Depends on: Layer 2, js-yaml, fs]
  ├─> core/tool-manager.ts    [Depends on: Layer 2-3, semver]
  ├─> core/dotfile-manager.ts [Depends on: Layer 3, STOW]
  └─> core/script-manager.ts  [Depends on: Layer 3]
  
Note: core/platform.ts merged into utils/platform.ts (YAGNI simplification)

Layer 5: Orchestration
  └─> core/sync-engine.ts     [Depends on: All Layer 4 managers]

Layer 6: Command Registrations
  ├─> commands/bootstrap.ts   [Depends on: Layer 5]
  ├─> commands/sync.ts        [Depends on: Layer 5]
  ├─> commands/tool.ts        [Depends on: core/config.ts, core/tool-manager.ts]
  ├─> commands/dotfile.ts     [Depends on: core/config.ts, core/dotfile-manager.ts]
  ├─> commands/script.ts      [Depends on: core/config.ts, core/script-manager.ts]
  ├─> commands/status.ts      [Depends on: core/config.ts]
  ├─> commands/config.ts      [Depends on: core/config.ts]
  └─> commands/index.ts       [Exports all registrations]

Layer 7: Entry Point
  └─> index.ts                [Depends on: Layer 6, Commander.js, utils/pipe.ts]

Layer 8: Bootstrap Scripts
  ├─> scripts/bootstrap-unix.sh
  └─> scripts/bootstrap-windows.ps1

Layer 9: Example Configuration
  ├─> config.yaml
  ├─> dotfiles/.bashrc
  └─> README.md
```

---

## Detailed Implementation Sequence

### 🏁 START HERE

**Prerequisites Checklist**:
- [ ] Node.js 18+ installed (`node --version`)
- [ ] Git initialized in repository
- [ ] All design documents reviewed
- [ ] Understanding of TDD cycle (Constitution III)

---

## Layer 0: Project Setup (30 minutes)

### ✅ 0.1 Create Directory Structure

```bash
mkdir -p src/{commands,core,models,utils,schemas}
mkdir -p tests/{unit/{commands,core,models,utils,schemas},integration,fixtures/{manifests,dotfiles}}
mkdir -p scripts dotfiles
```

**Verify**: Run `tree -L 3 -d` to confirm structure matches [plan.md lines 195-236](./plan.md#L195-L236)

---

### ✅ 0.2 Create Configuration Files

**Files to create**:
1. `package.json` - See [implementation-guide.md lines 29-65](./implementation-guide.md#L29-L65)
2. `tsconfig.json` - See [implementation-guide.md lines 71-92](./implementation-guide.md#L71-L92)
3. `biome.json` - See [implementation-guide.md lines 96-123](./implementation-guide.md#L96-L123)
4. `vitest.config.ts` - See [implementation-guide.md lines 127-150](./implementation-guide.md#L127-L150)

**Commands**:
```bash
npm install  # Install all dependencies
npm run lint  # Verify Biome.js works
npm test  # Verify Vitest works (no tests yet, should pass)
```

**Checkpoint**: All tools installed, linter runs, test runner works

---

### ✅ 0.3 Create Wrapper Scripts

**Reference**: [research.md lines 545-554](./research.md#L545-L554)

Create `dotfiles` and `dotfiles.ps1` as shown in [implementation-guide.md lines 152-169](./implementation-guide.md#L152-L169)

**Verify**: `./dotfiles --help` fails with "Cannot find module" (expected - no src/index.ts yet)

---

## Layer 1: Foundation (1 hour)

**Dependencies**: None - these are pure types and simple utilities

### ✅ 1.1 Type Models

**File**: `src/models/config.ts`  
**Reference**: [data-model.md](./data-model.md) - Copy interface definitions  
**Cross-Reference**: [implementation-guide.md lines 202-303](./implementation-guide.md#L202-L303)

**TDD Steps**:
1. **Write tests**: [implementation-guide.md lines 179-200](./implementation-guide.md#L179-L200)
2. **Run tests**: `npm test models/config.test.ts` → RED
3. **Implement**: Copy interfaces from data-model.md
4. **Run tests**: `npm test models/config.test.ts` → GREEN
5. **Refactor**: Add JSDoc comments

**What to copy from data-model.md**:
- Lines 15-23: ConfigManifest interface
- Lines 75-84: Tool interface
- Lines 265-272: DotfilesConfig interface
- Lines 320-328: Script interface
- Lines 366-381: MachineProfile interface
- Lines 427-446: SyncState interface

**Time**: 15 minutes

---

### ✅ 1.2 Pipe Utility

**File**: `src/utils/pipe.ts`  
**Reference**: [research.md lines 56-70](./research.md#L56-L70)

**TDD Steps**:
1. **Write tests**: [implementation-guide.md lines 399-418](./implementation-guide.md#L399-L418)
2. **Run tests**: `npm test utils/pipe.test.ts` → RED
3. **Implement**: Copy from research.md lines 56-70
4. **Run tests**: GREEN
5. **Refactor**: Add JSDoc

**Time**: 10 minutes

---

### ✅ 1.3 Logger Utility

**File**: `src/utils/logger.ts`  
**Reference**: [contracts/cli-commands.md lines 513-547](./contracts/cli-commands.md#L513-L547)

**TDD Steps**:
1. **Write tests**: [implementation-guide.md lines 334-369](./implementation-guide.md#L334-L369)
2. **Run tests**: RED
3. **Implement**: [implementation-guide.md lines 371-396](./implementation-guide.md#L371-L396)
4. **Run tests**: GREEN

**Time**: 20 minutes

---

### ✅ 1.4 Platform Utilities

**File**: `src/utils/platform.ts`  
**Reference**: [research.md lines 329-361](./research.md#L329-L361)

**TDD Steps**: See [implementation-guide.md lines 422-485](./implementation-guide.md#L422-L485)

**Time**: 15 minutes

**Checkpoint**: Layer 1 complete. Run `npm test -- tests/unit/{models,utils}` → all GREEN

---

## Layer 2: Validation & Platform (1 hour)

### ✅ 2.1 Zod Schemas

**File**: `src/schemas/manifest.ts`  
**Reference**: [contracts/yaml-schema.ts](./contracts/yaml-schema.ts) - **Copy entire file**  
**Dependencies**: `src/models/config.ts`, `zod`

**TDD Steps**:
1. **Write tests**: [implementation-guide.md lines 491-560](./implementation-guide.md#L491-L560)
2. **Run tests**: RED
3. **Implement**: Copy contracts/yaml-schema.ts to src/schemas/manifest.ts
4. **Run tests**: GREEN

**What this file provides**:
- `ToolSchema`, `ScriptSchema`, `DotfilesConfigSchema`, `ConfigManifestSchema`
- `validateConfigManifest()` function
- `inferUninstallCommand()` function  
- `getUninstallCommand()` function
- `isToolCompatible()`, `isScriptCompatible()` helpers

**Time**: 30 minutes

---

### ✅ 2.2 Additional Platform Utils

**File**: `src/core/platform.ts`  
**Purpose**: Higher-level platform detection and machine profiling

```typescript
import os from 'os';
import { detectPlatform, getOSVersion } from '~/utils/platform';
import type { MachineProfile } from '~/models/config';

export async function getCurrentMachineProfile(): Promise<MachineProfile> {
  return {
    machine_id: os.hostname(),
    platform: detectPlatform(),
    os_version: getOSVersion(),
    installed_tools: new Map(),
    last_sync: new Date(),
  };
}
```

**Time**: 15 minutes

**Checkpoint**: Layer 2 complete. Schemas validate correctly.

---

## Layer 3: Low-Level Utilities (1.5 hours)

### ✅ 3.1 Execution Utility

**File**: `src/utils/exec.ts`  
**Reference**: [research.md lines 351-388](./research.md#L351-L388)

```typescript
import { execa } from 'execa';
import type { Logger } from './logger';

export interface ExecOptions {
  dryRun?: boolean;
  logger: Logger;
  timeout?: number;
}

export async function executeCommand(
  command: string,
  options: ExecOptions
): Promise<{ success: boolean; output: string }> {
  // See research.md lines 354-377 for implementation
}
```

**Tests**: Mock execa, verify dry-run behavior, timeout handling, error cases

**Time**: 30 minutes

---

### ✅ 3.2 Git Utility

**File**: `src/utils/git.ts`

```typescript
import { execa } from 'execa';

export async function gitPull(repoPath: string): Promise<void> {
  await execa('git', ['pull'], { cwd: repoPath });
}

export async function gitStatus(repoPath: string): Promise<{
  clean: boolean;
  ahead: boolean;
}> {
  const { stdout } = await execa('git', ['status', '--porcelain'], { cwd: repoPath });
  return {
    clean: stdout.trim() === '',
    ahead: false,  // TODO: Check git rev-list
  };
}
```

**Tests**: Mock git commands, verify status parsing

**Time**: 20 minutes

---

### ✅ 3.3 Prompt Utility

**File**: `src/utils/prompt.ts`  
**Reference**: [contracts/cli-commands.md lines 221-240](./contracts/cli-commands.md#L221-L240)

```typescript
import inquirer from 'inquirer';

export async function confirmOperation(message: string): Promise<boolean> {
  const { confirmed } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirmed',
      message,
      default: false,
    },
  ]);
  return confirmed;
}

export async function selectOption<T extends string>(
  message: string,
  choices: T[]
): Promise<T> {
  const { selected } = await inquirer.prompt([
    {
      type: 'list',
      name: 'selected',
      message,
      choices,
    },
  ]);
  return selected;
}
```

**Time**: 20 minutes

**Checkpoint**: Layer 3 complete. All utilities tested and working.

---

## Layer 4: Core Managers (3 hours)

**These are the heart of the business logic**

### ✅ 4.1 Config Manager

**File**: `src/core/config.ts`  
**Reference**: 
- Pattern: [research.md lines 229-245](./research.md#L229-L245)
- Validation: [data-model.md lines 470-685](./data-model.md#L470-L685)

**Implementation**: See [implementation-guide.md lines 562-633](./implementation-guide.md#L562-L633)

**Tests**: See [implementation-guide.md lines 505-560](./implementation-guide.md#L505-L560)

**Key Functions**:
- `loadConfig(path)` - Load and validate YAML
- `saveConfig(path, config)` - Save with validation
- `validateConfig(config)` - Validate without file I/O
- `getConfigPath()` - Get default config location

**Cross-References**:
- YAML parsing: research.md lines 229-245
- Validation rules: data-model.md lines 470-685
- Schema: contracts/yaml-schema.ts

**Time**: 45 minutes

---

### ✅ 4.2 Tool Manager

**File**: `src/core/tool-manager.ts`  
**Reference**: [research.md lines 567-639](./research.md#L567-L639)

**Key Functions** (see implementation-guide.md lines 641-722):
- `getInstalledVersion(tool)` - Execute version check command
- `shouldUpdate(installed, desired)` - Compare versions
- `installTool(tool, platform, options)` - Execute install command
- `uninstallTool(tool, platform, options)` - Execute uninstall (explicit or inferred)
- `checkAllTools(tools)` - Parallel version checking

**Implementation Pattern**:
```typescript
import { execa } from 'execa';
import semver from 'semver';
import type { Tool, Platform } from '~/models/config';
import { getUninstallCommand } from '~/schemas/manifest';
import { Logger } from '~/utils/logger';

export async function getInstalledVersion(tool: Tool): Promise<string | null> {
  // Reference: research.md lines 574-589
  if (!tool.version_check) return null;
  
  try {
    const { stdout } = await execa('sh', ['-c', tool.version_check], {
      timeout: 5000,
    });
    
    // Extract version number (handles "v18.16.0" or "18.16.0")
    const versionMatch = stdout.match(/\d+\.\d+\.\d+/);
    return versionMatch ? versionMatch[0] : stdout.trim();
  } catch {
    return null; // Tool not installed
  }
}

export function shouldUpdate(installed: string | null, desired: string): boolean {
  // Reference: research.md lines 591-603
  if (desired === 'latest') return false;  // Always latest
  if (!installed) return true;  // Not installed
  
  if (semver.valid(installed) && semver.valid(desired)) {
    return semver.lt(installed, desired);
  }
  
  return installed !== desired;
}

export async function installTool(
  tool: Tool,
  platform: Platform,
  options: { dryRun: boolean; logger: Logger }
): Promise<{ success: boolean; output: string }> {
  // Reference: research.md lines 354-377
  const installCmd = tool.install[platform];
  if (!installCmd) {
    throw new Error(`No install command for ${tool.name} on ${platform}`);
  }
  
  if (options.dryRun) {
    options.logger.info(`[DRY-RUN] Would install: ${installCmd}`);
    return { success: true, output: '' };
  }
  
  try {
    const { stdout, stderr, all } = await execa('sh', ['-c', installCmd], {
      timeout: 300000,  // 5 minutes
      all: true,
    });
    options.logger.success(`Installed ${tool.name} successfully`);
    return { success: true, output: all || stdout };
  } catch (error: any) {
    options.logger.error(`Failed to install ${tool.name}: ${error.message}`);
    return { success: false, output: error.stderr || error.message };
  }
}

export async function uninstallTool(
  tool: Tool,
  platform: Platform,
  options: { dryRun: boolean; logger: Logger }
): Promise<{ success: boolean; output: string }> {
  // Reference: research.md lines 857-931 (uninstall strategy)
  const uninstallCmd = getUninstallCommand(tool, platform);
  
  if (options.dryRun) {
    options.logger.info(`[DRY-RUN] Would uninstall: ${uninstallCmd}`);
    return { success: true, output: '' };
  }
  
  try {
    const { stdout, stderr, all } = await execa('sh', ['-c', uninstallCmd], {
      timeout: 300000,
      all: true,
    });
    options.logger.success(`Uninstalled ${tool.name} successfully`);
    return { success: true, output: all || stdout };
  } catch (error: any) {
    options.logger.error(`Failed to uninstall ${tool.name}: ${error.message}`);
    return { success: false, output: error.stderr || error.message };
  }
}

export async function checkAllTools(
  tools: Tool[],
  platform: Platform
): Promise<Map<string, ToolStatus>> {
  // Reference: research.md lines 605-619
  // Parallel version checking
  const checks = tools.map(async (tool) => {
    if (!isToolCompatible(tool, platform)) {
      return [tool.name, { 
        installed: null, 
        needsUpdate: false, 
        compatible: false 
      }] as const;
    }
    
    const installed = await getInstalledVersion(tool);
    const needsUpdate = tool.version ? shouldUpdate(installed, tool.version) : false;
    
    return [tool.name, { 
      installed, 
      needsUpdate, 
      compatible: true 
    }] as const;
  });
  
  const results = await Promise.all(checks);
  return new Map(results);
}

interface ToolStatus {
  installed: string | null;
  needsUpdate: boolean;
  compatible: boolean;
}
```

**Tests**: See [implementation-guide.md lines 641-722](./implementation-guide.md#L641-L722)

**Time**: 1 hour

---

### ✅ 4.3 Dotfile Manager

**File**: `src/core/dotfile-manager.ts`  
**Reference**: [research.md lines 202-291](./research.md#L202-L291)

**Key Functions**:
- `linkDotfiles(sourceDir, targetDir, options)` - Create symlinks via STOW
- `unlinkDotfiles(sourceDir, targetDir)` - Remove symlinks
- `checkDotfileConflicts(sourceDir, targetDir)` - Detect existing files
- `backupFile(filePath)` - Backup existing file before linking

**Implementation Pattern**:
```typescript
import { execa } from 'execa';
import fs from 'fs/promises';
import path from 'path';
import type { DotfilesConfig } from '~/models/config';
import type { Logger } from '~/utils/logger';

export async function linkDotfiles(
  sourceDir: string,
  targetDir: string,
  options: { dryRun: boolean; logger: Logger }
): Promise<void> {
  // Reference: research.md lines 218-224
  if (options.dryRun) {
    options.logger.info(`[DRY-RUN] Would create symlinks from ${sourceDir} to ${targetDir}`);
    return;
  }
  
  await execa('stow', [
    '--target', targetDir,
    '--dir', path.dirname(sourceDir),
    path.basename(sourceDir),
  ]);
  
  options.logger.success('Dotfiles linked successfully');
}

export async function checkDotfileConflicts(
  sourceDir: string,
  targetDir: string
): Promise<string[]> {
  // Run stow --simulate to detect conflicts
  try {
    await execa('stow', [
      '--simulate',
      '--target', targetDir,
      '--dir', path.dirname(sourceDir),
      path.basename(sourceDir),
    ]);
    return [];  // No conflicts
  } catch (error: any) {
    // Parse stderr for conflict messages
    const conflicts = error.stderr
      .split('\n')
      .filter((line: string) => line.includes('existing target'))
      .map((line: string) => line.trim());
    return conflicts;
  }
}

export async function backupFile(filePath: string): Promise<string> {
  const backupPath = `${filePath}.bak`;
  await fs.copyFile(filePath, backupPath);
  return backupPath;
}
```

**Tests**: Mock stow commands, verify conflict detection, backup creation

**Time**: 45 minutes

---

### ✅ 4.4 Script Manager

**File**: `src/core/script-manager.ts`  
**Reference**: [data-model.md lines 317-360](./data-model.md#L317-L360)

**Key Functions**:
- `deployScript(script, options)` - Copy script and set permissions
- `undeployScript(script)` - Remove deployed script

**Implementation**:
```typescript
import fs from 'fs/promises';
import path from 'path';
import type { Script } from '~/models/config';
import type { Logger } from '~/utils/logger';

export async function deployScript(
  script: Script,
  repoRoot: string,
  options: { dryRun: boolean; logger: Logger }
): Promise<void> {
  const sourcePath = path.join(repoRoot, script.source);
  const targetPath = script.target.replace(/^~/, process.env.HOME || '');
  
  if (options.dryRun) {
    options.logger.info(`[DRY-RUN] Would deploy ${script.name} to ${targetPath}`);
    return;
  }
  
  // Ensure target directory exists
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  
  // Copy script
  await fs.copyFile(sourcePath, targetPath);
  
  // Set executable if requested
  if (script.executable !== false) {
    await fs.chmod(targetPath, 0o755);
  }
  
  options.logger.success(`Deployed script: ${script.name}`);
}
```

**Tests**: Verify file copy, permission setting, dry-run mode

**Time**: 30 minutes

**Checkpoint**: Layer 4 complete. All managers tested independently.

---

## Layer 5: Orchestration (2 hours)

### ✅ 5.1 Sync Engine

**File**: `src/core/sync-engine.ts`  
**Reference**: [research.md lines 585-641](./research.md#L585-L641)  
**Dependencies**: All Layer 4 managers

**This is complex - implements resumable sync**

**Key Functions**:
- `sync(options)` - Main sync orchestrator
- `loadOrCreateState()` - Resume capability
- `executeStep(step)` - Execute single sync step
- `markStepComplete(state, step)` - Update state file
- `cleanupState()` - Remove state file on completion

**Implementation Pattern**:
```typescript
import type { ConfigManifest, SyncState, SyncStep, SyncResult } from '~/models/config';
import { detectPlatform } from '~/utils/platform';
import { checkAllTools, installTool } from './tool-manager';
import { linkDotfiles } from './dotfile-manager';
import { deployScript } from './script-manager';
import fs from 'fs/promises';
import path from 'path';

export interface SyncOptions {
  dryRun?: boolean;
  toolsOnly?: boolean;
  dotfilesOnly?: boolean;
  scriptsOnly?: boolean;
  logger: Logger;
}

export class SyncEngine {
  private stateFile = '.dotfiles-sync-state.json';
  private repoRoot: string;
  
  constructor(repoRoot: string) {
    this.repoRoot = repoRoot;
  }
  
  async sync(config: ConfigManifest, options: SyncOptions): Promise<SyncResult> {
    // Reference: research.md lines 605-619 (parallel checks)
    const platform = detectPlatform();
    const startTime = Date.now();
    
    // Load or create state for resumability
    const state = await this.loadOrCreateState();
    
    const result: SyncResult = {
      success: true,
      tools: { installed: 0, updated: 0, skipped: 0, failed: 0 },
      dotfiles: { linked: 0, conflicts: 0 },
      scripts: { deployed: 0 },
      duration_ms: 0,
    };
    
    try {
      // Sync tools (if not dotfiles-only or scripts-only)
      if (!options.dotfilesOnly && !options.scriptsOnly) {
        const toolResults = await this.syncTools(config.tools, platform, options, state);
        result.tools = toolResults;
      }
      
      // Sync dotfiles (if not tools-only or scripts-only)
      if (!options.toolsOnly && !options.scriptsOnly) {
        const dotfileResults = await this.syncDotfiles(config.dotfiles, options, state);
        result.dotfiles = dotfileResults;
      }
      
      // Sync scripts (if not tools-only or dotfiles-only)
      if (!options.toolsOnly && !options.dotfilesOnly) {
        const scriptResults = await this.syncScripts(config.scripts, platform, options, state);
        result.scripts = scriptResults;
      }
      
      // Cleanup state on success
      await this.cleanupState();
      
    } catch (error: any) {
      // Save state for resume
      await this.saveState(state);
      throw new Error(`Sync interrupted: ${error.message}. Run 'dotfiles sync' to resume.`);
    }
    
    result.duration_ms = Date.now() - startTime;
    return result;
  }
  
  private async syncTools(
    tools: Tool[],
    platform: Platform,
    options: SyncOptions,
    state: SyncState
  ): Promise<{ installed: number; updated: number; skipped: number; failed: number }> {
    // Implementation: Check versions in parallel, install/update as needed
    // See research.md lines 605-619 for parallel checking pattern
  }
  
  // ... other methods
}
```

**Tests**: 
- Integration test: Full sync workflow
- Unit tests: State management, step execution, resume capability

**Time**: 2 hours (complex orchestration logic)

**Checkpoint**: Sync engine works end-to-end with all managers

---

## Layer 6: CLI Commands (4 hours)

**Reference for ALL commands**: [contracts/cli-commands.md](./contracts/cli-commands.md)

### ✅ 6.1 Sync Command

**File**: `src/commands/sync.ts`  
**Reference**: [contracts/cli-commands.md lines 118-235](./contracts/cli-commands.md#L118-L235)

**Pattern** (all commands follow this):
```typescript
import type { Command } from 'commander';
import { loadConfig } from '~/core/config';
import { SyncEngine } from '~/core/sync-engine';
import { Logger } from '~/utils/logger';

/**
 * Register sync command
 * Reference: contracts/cli-commands.md lines 118-235
 */
export function registerSync(program: Command): Command {
  program
    .command('sync')
    .description('Sync tools, dotfiles, and scripts')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output in JSON format')
    .option('--tools-only', 'Sync only tools')
    .option('--dotfiles-only', 'Sync only dotfiles')
    .option('--scripts-only', 'Sync only scripts')
    .action(async (options) => {
      const logger = new Logger({ json: options.json });
      
      try {
        // Load config
        const config = await loadConfig('./config.yaml');
        
        // Execute sync
        const engine = new SyncEngine(process.cwd());
        const result = await engine.sync(config, { ...options, logger });
        
        // Output results (human-readable or JSON)
        if (options.json) {
          console.log(JSON.stringify(result, null, 2));
        } else {
          logger.success('Sync complete!');
          logger.info(`Tools: ${result.tools.installed} installed, ${result.tools.skipped} skipped`);
          logger.info(`Dotfiles: ${result.dotfiles.linked} linked`);
          logger.info(`Scripts: ${result.scripts.deployed} deployed`);
        }
        
        process.exit(0);
      } catch (error: any) {
        logger.error(error.message);
        process.exit(2);
      }
    });
  
  return program;
}
```

**Tests**: Integration test matching [spec.md User Stories 2, 3, 5](./spec.md)

**Time**: 45 minutes

---

### ✅ 6.2 Tool Command

**File**: `src/commands/tool.ts`  
**Reference**: [contracts/cli-commands.md lines 237-368](./contracts/cli-commands.md#L237-L368)

**Subcommands**: add, remove, list

**Pattern**:
```typescript
export function registerTool(program: Command): Command {
  const tool = program
    .command('tool')
    .description('Manage tools');
  
  // tool add
  tool
    .command('add <name>')
    .description('Add a new tool to configuration')
    .option('--install <cmd>', 'Installation command')
    .option('--version <ver>', 'Desired version', 'latest')
    .option('--version-check <cmd>', 'Version check command')
    .option('--platform <plat...>', 'Platform constraints')
    .action(async (name, options) => {
      // Reference: contracts/cli-commands.md lines 248-310
      // Interactive prompts if --install not provided
      // Validation: Check duplicate names
      // Save to config.yaml
    });
  
  // tool remove
  tool
    .command('remove <name>')
    .description('Remove a tool from configuration')
    .option('--uninstall', 'Also uninstall from current machine')
    .action(async (name, options) => {
      // Reference: contracts/cli-commands.md lines 312-346
      // If --uninstall, call uninstallTool with confirmation
      // Remove from config.yaml
    });
  
  // tool list
  tool
    .command('list')
    .option('--status', 'Show installation status')
    .action(async (options) => {
      // Reference: contracts/cli-commands.md lines 348-368
      // Load config, check versions, display table
    });
  
  return program;
}
```

**Tests**: Unit tests for each subcommand, integration test for add→remove workflow

**Time**: 1.5 hours

---

### ✅ 6.3 Other Commands

**Files**: `src/commands/{dotfile.ts, script.ts, status.ts, config.ts, bootstrap.ts}`  
**Pattern**: Similar to tool command - register subcommands

**Reference Map**:
- `dotfile.ts`: contracts/cli-commands.md lines 370-451
- `script.ts`: contracts/cli-commands.md lines 453-507
- `status.ts`: contracts/cli-commands.md lines 509-537
- `config.ts`: contracts/cli-commands.md lines 539-586
- `bootstrap.ts`: contracts/cli-commands.md lines 47-116

**Time**: 2 hours (all remaining commands)

---

### ✅ 6.4 Command Exports

**File**: `src/commands/index.ts`  
**Reference**: [research.md lines 100-110](./research.md#L100-L110)

```typescript
export { registerBootstrap } from './bootstrap';
export { registerSync } from './sync';
export { registerTool } from './tool';
export { registerDotfile } from './dotfile';
export { registerScript } from './script';
export { registerStatus } from './status';
export { registerConfig } from './config';
```

**Time**: 5 minutes

---

## Layer 7: Entry Point (30 minutes)

### ✅ 7.1 Main CLI Entry

**File**: `src/index.ts`  
**Reference**: [research.md lines 28-54](./research.md#L28-L54)

**Implementation** (Exactly as designed):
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

// Functional composition of all commands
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

**Test**: Run `./dotfiles --help` - should show all commands

**Checkpoint**: CLI is functional! All commands available.

---

## Layer 8: Bootstrap Scripts (2 hours)

### ✅ 8.1 Unix Bootstrap

**File**: `scripts/bootstrap-unix.sh`  
**Reference**: [research.md lines 476-577](./research.md#L476-L577)

**Copy complete script** from research.md - already fully designed with:
- Git authentication error handling
- Node.js installation if missing
- Local npm install (not global)
- Wrapper script creation
- Symlink to ~/bin
- Initial sync execution

**Test**: Run on fresh VM/Docker container

**Time**: 1 hour

---

### ✅ 8.2 Windows Bootstrap

**File**: `scripts/bootstrap-windows.ps1`  
**Reference**: [research.md lines 579-652](./research.md#L579-L652)

**Test**: Run on Windows machine or WSL

**Time**: 1 hour

---

## Layer 9: Integration Tests (3 hours)

**Reference**: [spec.md User Scenarios](./spec.md#L20-L102)

### ✅ 9.1 User Story Tests

Each user story becomes an integration test:

**Test**: `tests/integration/bootstrap.test.ts`  
**Validates**: [spec.md User Story 1](./spec.md#L22-L34) - Bootstrap Development Environment

**Test**: `tests/integration/tool-lifecycle.test.ts`  
**Validates**: [spec.md User Story 2](./spec.md#L38-L52) - Add New Tool and Sync

**Test**: `tests/integration/dotfile-sync.test.ts`  
**Validates**: [spec.md User Story 3](./spec.md#L55-L69) - Update Dotfiles and Propagate

**Test**: `tests/integration/tool-removal.test.ts`  
**Validates**: [spec.md User Story 4](./spec.md#L72-L85) - Remove Deprecated Tool

**Test**: `tests/integration/script-management.test.ts`  
**Validates**: [spec.md User Story 5](./spec.md#L88-L101) - Define and Share Scripts

---

## Layer 10: Documentation & Examples (2 hours)

### ✅ 10.1 Example Configuration

**File**: `config.yaml`  
**Reference**: [contracts/yaml-schema.ts EXAMPLE_CONFIG](./contracts/yaml-schema.ts#L496-L556)

Copy the EXAMPLE_CONFIG to config.yaml as YAML format

---

### ✅ 10.2 Example Dotfiles

Create sample dotfiles for testing and documentation:
- `dotfiles/.bashrc`
- `dotfiles/.vimrc`
- `dotfiles/.gitconfig`

---

### ✅ 10.3 README

**Reference**: [quickstart.md](./quickstart.md) - Adapt for repository README

Include:
- Quick start section
- Installation instructions
- Usage examples
- Troubleshooting
- Contributing guidelines

---

## Implementation Checklist

Track your progress through each layer:

### Layer 0: Setup
- [ ] Directory structure created
- [ ] package.json configured
- [ ] tsconfig.json configured
- [ ] biome.json configured
- [ ] vitest.config.ts configured
- [ ] Wrapper scripts created
- [ ] Dependencies installed

### Layer 1: Foundation
- [ ] models/config.ts (types)
- [ ] utils/pipe.ts (pure function)
- [ ] utils/logger.ts (output formatting)
- [ ] utils/platform.ts (platform detection)

### Layer 2: Validation
- [ ] schemas/manifest.ts (Zod schemas)

### Layer 3: Low-Level Utils  
- [ ] utils/exec.ts (command execution)
- [ ] utils/git.ts (git operations)
- [ ] utils/prompt.ts (user interaction)

### Layer 4: Core Managers (Simplified - 4 modules instead of 5)
- [ ] core/config.ts (YAML management)
- [ ] core/tool-manager.ts (tool install/uninstall/version)
- [ ] core/dotfile-manager.ts (STOW wrapper)
- [ ] core/script-manager.ts (script deployment)

**YAGNI Simplification**: Removed core/platform.ts (merged into utils/platform.ts)

### Layer 5: Orchestration
- [ ] core/sync-engine.ts (sync orchestrator)

### Layer 6: Commands
- [ ] commands/sync.ts
- [ ] commands/tool.ts (add, remove, list)
- [ ] commands/dotfile.ts (link, unlink, list)
- [ ] commands/script.ts (add, remove, list)
- [ ] commands/status.ts
- [ ] commands/config.ts (validate, edit)
- [ ] commands/bootstrap.ts
- [ ] commands/index.ts (exports)

### Layer 7: Entry Point
- [ ] index.ts (Commander setup with pipe)

### Layer 8: Bootstrap Scripts
- [ ] scripts/bootstrap-unix.sh
- [ ] scripts/bootstrap-windows.ps1

### Layer 9: Integration Tests
- [ ] tests/integration/bootstrap.test.ts (US1)
- [ ] tests/integration/tool-lifecycle.test.ts (US2)
- [ ] tests/integration/dotfile-sync.test.ts (US3)
- [ ] tests/integration/tool-removal.test.ts (US4)
- [ ] tests/integration/script-management.test.ts (US5)

### Layer 10: Documentation
- [ ] config.yaml (example)
- [ ] dotfiles/.bashrc, .vimrc, .gitconfig
- [ ] README.md
- [ ] .stow-local-ignore
- [ ] CONTRIBUTING.md

---

## Quick Reference Guide

When implementing any module, use this process:

1. **Find the design**: Check cross-reference map above
2. **Write test first**: See implementation-guide.md for test patterns
3. **Run test** (`npm test <file>.test.ts`): Should be RED
4. **Implement**: Copy/adapt code from research.md or contracts/
5. **Run test again**: Should be GREEN
6. **Refactor**: Add JSDoc, improve readability
7. **Verify coverage**: `npm run test:coverage`
8. **Lint**: `npm run lint:fix`
9. **Check off** in checklist above

---

## Time Estimates by Layer

| Layer | What | Time | Running Total |
|-------|------|------|---------------|
| 0 | Setup | 0.5h | 0.5h |
| 1 | Foundation | 1h | 1.5h |
| 2 | Validation | 0.5h | 2h |
| 3 | Utils | 1.5h | 3.5h |
| 4 | Managers (Simplified) | 2.5h | 6h |
| 5 | Orchestration (Simplified) | 1.5h | 7.5h |
| 6 | Commands | 4h | 11.5h |
| 7 | Entry Point | 0.5h | 12h |
| 8 | Bootstrap | 2h | 14h |
| 9 | Integration Tests | 3h | 17h |
| 10 | Documentation | 2h | 19h |

**Total**: ~19 hours (2.4 work days)

**YAGNI Simplifications**: 
- Removed MachineProfile module (saved 30 min)
- Simplified SyncState (saved 30 min)
- Merged core/platform.ts into utils/platform.ts (saved 15 min)
- Reduced: 21h → 19h (2 hours saved, ~10% faster)

---

## Cross-Reference Matrix

| When Building | Look Here | For What |
|--------------|-----------|----------|
| Any module | spec.md | Requirements (FR-###) |
| Any command | contracts/cli-commands.md | Input/output contracts |
| Any type | data-model.md | Entity definitions |
| Any validation | data-model.md lines 470-685 | Validation rules |
| Any schema | contracts/yaml-schema.ts | Zod implementation |
| Platform detection | research.md lines 329-361 | Pattern + code |
| STOW integration | research.md lines 202-291 | Pattern + code |
| Version checking | research.md lines 567-639 | Pattern + code |
| Uninstall inference | research.md lines 857-931 | Pattern + code |
| Bootstrap scripts | research.md lines 476-652 | Complete scripts |
| CLI composition | research.md lines 28-110 | Functional pattern |
| Error messages | contracts/cli-commands.md | Message templates |
| Test scenarios | spec.md User Stories | Acceptance criteria |

---

## Constitutional Compliance Checklist

Before considering any module "done":

- [ ] **Tests written first** (Constitution III)
- [ ] **80% coverage** (Constitution Quality Gates)
- [ ] **Linting passes** (`npm run lint`)
- [ ] **JSDoc comments** on all public functions
- [ ] **Error handling** for all external operations (Constitution V)
- [ ] **Platform compatibility** considered (Constitution IV)
- [ ] **Performance acceptable** (< 500ms for sync commands)

---

**Ready to begin implementation!** Start at Layer 0 and work sequentially through Layer 10.

