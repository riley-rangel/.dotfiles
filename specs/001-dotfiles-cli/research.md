# Research: Dotfiles CLI

**Phase**: 0 - Outline & Research  
**Date**: October 19, 2025  
**Purpose**: Resolve technical unknowns and establish implementation patterns

## Research Tasks

### 1. TypeScript CLI Architecture with Commander.js

**Decision**: Use Commander.js v11+ for CLI framework with TypeScript

**Rationale**:
- Industry standard with 30k+ GitHub stars and excellent TypeScript support
- Built-in support for subcommands, options, and help generation
- Autocomplete support and excellent error handling
- Well-documented patterns for testing CLI applications

**Implementation Pattern Decision**: After evaluation, using **Functional Composition** approach

**Rationale**:
- Aligns with Constitution III (Test-First Development) - each command is independently testable
- Scales well with 7+ commands without cluttering main entry point
- Enables conditional command registration (e.g., platform-specific commands)
- Improves maintainability by enforcing clear module boundaries
- Functional approach is idiomatic in modern TypeScript

**Implementation Pattern** (Functional Composition):
```typescript
// src/index.ts
import { Command } from 'commander';
import { version } from '../package.json';
import * as commands from './commands';
import { pipe } from './utils/pipe';

const program = new Command();
program
  .name('dotfiles')
  .description('Manage development environment across machines')
  .version(version);

// Compose all command registrations functionally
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

**Utility Implementation**:
```typescript
// src/utils/pipe.ts
/**
 * Compose functions left-to-right (pipe pattern)
 * Each function receives the output of the previous function
 * 
 * @example
 * const addTwo = (x: number) => x + 2;
 * const multiplyThree = (x: number) => x * 3;
 * const result = pipe(addTwo, multiplyThree)(5); // (5 + 2) * 3 = 21
 */
export function pipe<T>(...fns: Array<(arg: T) => T>): (initial: T) => T {
  return (initial: T) => fns.reduce((acc, fn) => fn(acc), initial);
}
```

**Command Registration Pattern**:
```typescript
// src/commands/sync.ts
import type { Command } from 'commander';
import { syncAction } from '../core/sync-engine';

/**
 * Register sync command with program
 * Pure function: Command -> Command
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
      await syncAction(options);
    });
  
  return program;
}
```

**Exporting All Registrations**:
```typescript
// src/commands/index.ts
export { registerBootstrap } from './bootstrap';
export { registerSync } from './sync';
export { registerTool } from './tool';
export { registerDotfile } from './dotfile';
export { registerScript } from './script';
export { registerStatus } from './status';
export { registerConfig } from './config';
```

**Benefits**:
1. **Testability**: Each registration function is a pure function `(Command) => Command`
2. **Isolation**: Commands can be tested independently without full CLI context
3. **Composability**: Easy to add conditional logic (e.g., platform-specific commands)
4. **Readability**: Clear separation of concerns, each command in its own file
5. **Type Safety**: TypeScript enforces correct function signatures

**Testing Pattern**:
```typescript
// tests/unit/commands/sync.test.ts
import { describe, it, expect } from 'vitest';
import { Command } from 'commander';
import { registerSync } from '~/commands/sync';

describe('registerSync', () => {
  it('returns Command instance', () => {
    const program = new Command();
    const result = registerSync(program);
    expect(result).toBeInstanceOf(Command);
  });

  it('registers sync command with correct options', () => {
    const program = new Command();
    registerSync(program);
    
    const cmd = program.commands.find(c => c.name() === 'sync');
    expect(cmd).toBeDefined();
    expect(cmd?.options).toHaveLength(5);
    expect(cmd?.options.map(o => o.long)).toContain('--dry-run');
    expect(cmd?.options.map(o => o.long)).toContain('--json');
  });

  it('can be composed with other commands', () => {
    const program = new Command();
    const composed = pipe(
      registerSync,
      registerStatus,
    )(program);
    
    expect(composed.commands).toHaveLength(2);
  });
});
```

**Alternative: Imperative Registration** (Simpler but less testable):
```typescript
// src/index.ts - NOT using this approach
import { Command } from 'commander';

const program = new Command()
  .name('dotfiles')
  .version(version);

// Directly register commands (imperative)
program
  .command('sync')
  .description('...')
  .action(async (options) => { /* ... */ });

program
  .command('tool')
  .description('...')
  .action(async (options) => { /* ... */ });

program.parse();
```

**Why Functional is Better Here**:
- 7 commands would make index.ts very long (100+ lines)
- Hard to test individual command registrations
- Difficult to conditionally include commands
- Violates single responsibility principle

**Best Practices**:
- Each command registration is a pure function: `(Command) => Command`
- Separate command implementations into `src/commands/`
- Use dependency injection for testability within action handlers
- Provide both human-readable and `--json` output
- Consistent error codes (0 = success, 1 = user error, 2 = system error)

**Framework Alternatives Considered**:
- **yargs**: More verbose API, less TypeScript-friendly
- **oclif**: Over-engineered for this use case, adds complexity
- **cac**: Smaller footprint but less mature ecosystem

---

### 2. GNU Stow Integration for Dotfile Management

**Decision**: Use GNU Stow as external dependency for symlink management

**Rationale**:
- Battle-tested tool (30+ years) specifically designed for symlink farms
- Handles collision detection and cleanup automatically
- Cross-platform available (Linux/macOS via package managers, Windows via WSL)
- Simple interface: `stow <package>` creates symlinks from repo to home directory

**Implementation Pattern**:
```typescript
// src/core/dotfile-manager.ts
import { execa } from 'execa';

export async function linkDotfiles(dotfilesDir: string, homeDir: string): Promise<void> {
  // STOW convention: dotfiles stored in subdirectory
  await execa('stow', ['--target', homeDir, '--dir', dotfilesDir, 'dotfiles'], {
    cwd: dotfilesDir
  });
}

export async function unlinkDotfiles(dotfilesDir: string, homeDir: string): Promise<void> {
  await execa('stow', ['--delete', '--target', homeDir, '--dir', dotfilesDir, 'dotfiles']);
}
```

**Directory Structure** (STOW-compatible):
```
repo-root/
├── dotfiles/         # STOW package directory
│   ├── .bashrc      # Will link to ~/.bashrc
│   ├── .vimrc       # Will link to ~/.vimrc
│   └── .config/     # Nested directory support
│       └── nvim/
└── config.yaml      # Tool manifest
```

**Edge Cases Handled**:
- Pre-existing files: Use `stow --adopt` to move existing files into repo, then restore
- Conflict resolution: Check `stow --simulate` first, prompt user for conflicts
- Broken symlinks: `stow --restow` to recreate

**Windows Considerations**:
- Windows Subsystem for Linux (WSL): STOW works natively
- Native Windows: Use PowerShell symlink cmdlets as fallback (custom implementation)
- Detection logic: Check for WSL first, fall back to native Windows symlinks

**Alternatives Considered**:
- **Custom symlink implementation**: Reinventing the wheel, error-prone
- **yadm/chezmoi**: Full dotfile managers, too opinionated, conflicts with our CLI design
- **homesick**: Ruby-based, adds runtime dependency

---

### 3. YAML Configuration Management

**Decision**: Use js-yaml for parsing + Zod for schema validation

**Rationale**:
- js-yaml: Most popular YAML library for Node.js (8k+ stars), supports YAML 1.2
- Zod: TypeScript-first schema validation with excellent error messages
- Combined approach: parse with js-yaml, validate with Zod for type safety

**Implementation Pattern**:
```typescript
// src/schemas/manifest.ts
import { z } from 'zod';

export const ToolSchema = z.object({
  name: z.string(),
  platforms: z.array(z.enum(['macos', 'linux', 'windows'])).optional(),
  install: z.record(z.string(), z.string()), // { macos: "brew install X", linux: "apt install X" }
  version_check: z.string().optional(), // e.g., "node --version"
  version: z.union([z.string(), z.literal('latest')]).optional(),
});

export const ConfigManifestSchema = z.object({
  version: z.string(), // Manifest schema version
  tools: z.array(ToolSchema),
  dotfiles: z.object({
    source_dir: z.string(),
    files: z.array(z.string()),
  }),
  scripts: z.array(z.object({
    name: z.string(),
    source: z.string(),
    target: z.string(),
    executable: z.boolean().optional(),
  })),
});

// src/core/config.ts
import yaml from 'js-yaml';
import fs from 'fs/promises';

export async function loadConfig(path: string): Promise<ConfigManifest> {
  const content = await fs.readFile(path, 'utf-8');
  const raw = yaml.load(content);
  return ConfigManifestSchema.parse(raw); // Throws if invalid
}
```

**YAML Manifest Example**:
```yaml
version: "1.0"

tools:
  - name: node
    platforms: [macos, linux]
    install:
      macos: "brew install node@18"
      linux: "curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs"
    version_check: "node --version"
    version: "18.16.0"
  
  - name: vim
    install:
      macos: "brew install vim"
      linux: "sudo apt-get install vim"
    version_check: "vim --version | head -n1"
    version: latest

dotfiles:
  source_dir: "./dotfiles"
  files:
    - .bashrc
    - .vimrc
    - .gitconfig

scripts:
  - name: backup-db
    source: "./scripts/backup-db.sh"
    target: "~/bin/backup-db"
    executable: true
```

**Schema Evolution Strategy**:
- Include `version` field in manifest for backward compatibility
- Future versions can migrate old manifests automatically
- Validate manifest version before processing

**Alternatives Considered**:
- **TOML**: Less human-readable for nested structures
- **JSON**: No comments support, less git-friendly
- **YAML + ajv**: AJV is JSON Schema based, less TypeScript-native than Zod

---

### 4. Cross-Platform Command Execution

**Decision**: Use execa for command execution with platform detection

**Rationale**:
- execa: Modern, cross-platform process execution library
- Better error handling than child_process
- Built-in support for command quoting, shell escaping
- Promise-based API fits TypeScript async/await

**Platform Detection**:
```typescript
// src/core/platform.ts
export type Platform = 'macos' | 'linux' | 'windows';

export function detectPlatform(): Platform {
  const platform = process.platform;
  if (platform === 'darwin') return 'macos';
  if (platform === 'linux') return 'linux';
  if (platform === 'win32') return 'windows';
  throw new Error(`Unsupported platform: ${platform}`);
}

export function isCompatible(tool: Tool): boolean {
  if (!tool.platforms || tool.platforms.length === 0) return true; // cross-platform
  return tool.platforms.includes(detectPlatform());
}
```

**Command Execution**:
```typescript
// src/utils/exec.ts
import { execa } from 'execa';

export async function executeToolInstall(
  installCmd: string,
  options: { dryRun?: boolean; logger: Logger }
): Promise<{ success: boolean; output: string }> {
  const { logger, dryRun } = options;
  
  if (dryRun) {
    logger.info(`[DRY-RUN] Would execute: ${installCmd}`);
    return { success: true, output: '' };
  }

  try {
    const { stdout, stderr } = await execa('sh', ['-c', installCmd], {
      timeout: 300000, // 5 minutes
      all: true,
    });
    logger.success(`Installed successfully`);
    return { success: true, output: stdout + stderr };
  } catch (error) {
    logger.error(`Installation failed: ${error.message}`);
    return { success: false, output: error.stderr || error.message };
  }
}
```

**Windows Execution**:
- Detect WSL vs native Windows
- WSL: Use bash -c for Unix commands
- Native Windows: Use PowerShell for commands, translate package managers
- Manifest can specify Windows-specific commands

---

### 5. Bootstrap Script Patterns

**Decision**: Provide three bootstrap scripts (bash for Unix, PowerShell for Windows)

**Bootstrap Requirements**:
1. Check for prerequisites (git, Node.js)
2. Verify git authentication (optional but recommended)
3. Clone/pull dotfiles repository
4. Install dependencies locally (`npm install` in repo)
5. Make CLI wrapper executable and add to PATH
6. Run initial sync

**CLI Installation Strategy**: Repository-Local (not global)

**Decision**: CLI lives inside the dotfiles repository, not installed globally

**Rationale**:
- **Version consistency**: Config and CLI are versioned together, preventing breaking changes
- **Self-contained**: Entire development environment (including management tool) in one repo
- **Easy updates**: `git pull` updates both config and CLI simultaneously
- **Team collaboration**: Everyone uses same CLI version, no "works on my machine" issues
- **No global pollution**: Doesn't affect global npm packages or require sudo

**How it works**:
```bash
~/.dotfiles/
├── src/              # CLI source code (TypeScript)
├── package.json      # CLI dependencies (local install)
├── dotfiles          # Wrapper script: runs `npx tsx src/index.ts "$@"`
└── config.yaml       # User configuration

# Bootstrap creates symlink
~/bin/dotfiles -> ~/.dotfiles/dotfiles

# User runs
dotfiles sync  # Actually executes ~/.dotfiles/dotfiles -> npx tsx src/index.ts sync
```

**Comparison with Global Install**:

| Aspect | Repo-Local (Chosen) | Global Install |
|--------|---------------------|----------------|
| Version consistency | ✅ Guaranteed | ❌ Can drift |
| Updates | `git pull` | `npm install -g` on each machine |
| Breaking changes | ✅ Config + CLI in sync | ❌ Can mismatch |
| Setup complexity | +1 step (symlink) | Simpler |
| Global packages | ✅ None | ❌ Adds one |

**Why Repo-Local is Better for Dotfiles**:
- The CLI is intimately tied to config.yaml schema version
- If config uses new features, CLI must understand them
- The CLI IS part of the development environment being managed
- Aligns with spec: "CLI would be used within a remote repository"

**Git Authentication Handling**:
- Bootstrap script prefers HTTPS URLs (simpler for users, supports credential caching)
- If clone fails with authentication error, provide clear guidance
- Detect SSH vs HTTPS URL and suggest appropriate authentication method
- Support both public and private repositories

**Unix Bootstrap (scripts/bootstrap-unix.sh)**:
```bash
#!/usr/bin/env bash
set -euo pipefail

REPO_URL="${1:-}"
DOTFILES_DIR="${HOME}/.dotfiles"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Dotfiles CLI Bootstrap${NC}"

# Check for git
if ! command -v git &> /dev/null; then
  echo -e "${RED}Error: git is required but not installed${NC}"
  exit 1
fi

# Check for Node.js
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}Node.js not found. Installing via package manager...${NC}"
  # Platform-specific Node.js installation
  if [[ "$OSTYPE" == "darwin"* ]]; then
    if ! command -v brew &> /dev/null; then
      echo -e "${RED}Error: Homebrew is required on macOS${NC}"
      exit 1
    fi
    brew install node
  elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
  fi
fi

# Clone or update repository
if [[ -d "$DOTFILES_DIR" ]]; then
  echo -e "${YELLOW}Updating existing dotfiles repository...${NC}"
  cd "$DOTFILES_DIR" && git pull
else
  echo "Cloning dotfiles repository..."
  if ! git clone "$REPO_URL" "$DOTFILES_DIR" 2>&1; then
    echo -e "${RED}Error: Failed to clone repository${NC}"
    echo ""
    echo "This might be due to:"
    echo "  1. Repository is private and requires authentication"
    echo "  2. SSH key not configured (if using git@github.com URL)"
    echo "  3. Network connectivity issues"
    echo ""
    echo "Solutions:"
    echo "  • For HTTPS: Set up credential caching"
    echo "    git config --global credential.helper cache"
    echo ""
    echo "  • For SSH: Set up SSH key with GitHub"
    echo "    ssh-keygen -t ed25519 -C 'your_email@example.com'"
    echo "    cat ~/.ssh/id_ed25519.pub  # Add to GitHub Settings > SSH Keys"
    echo ""
    echo "  • Use HTTPS URL instead:"
    echo "    https://github.com/username/dotfiles.git"
    exit 1
  fi
fi

# Install dependencies locally (not globally)
echo "📦 Installing dependencies..."
npm install

# Create CLI wrapper script if it doesn't exist
if [[ ! -f "dotfiles" ]]; then
  cat > dotfiles << 'EOF'
#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "$0" || echo "$0")")" && pwd)"
cd "$SCRIPT_DIR"
npx --yes tsx src/index.ts "$@"
EOF
fi

# Make wrapper executable
chmod +x dotfiles

# Add to PATH via symlink
mkdir -p "$BIN_DIR"
ln -sf "$DOTFILES_DIR/dotfiles" "$BIN_DIR/dotfiles"

# Verify installation
if command -v dotfiles &> /dev/null; then
  echo -e "${GREEN}✅ CLI installed successfully${NC}"
  dotfiles --version
else
  echo -e "${YELLOW}⚠️  Add $BIN_DIR to your PATH:${NC}"
  echo "  export PATH=\"\$HOME/bin:\$PATH\""
fi

# Run initial sync
echo -e "${GREEN}🔄 Running initial sync...${NC}"
"$DOTFILES_DIR/dotfiles" sync

echo -e "${GREEN}✅ Bootstrap complete!${NC}"
```

**Windows Bootstrap (scripts/bootstrap-windows.ps1)**:
```powershell
param(
    [string]$RepoUrl
)

$ErrorActionPreference = "Stop"
$DotfilesDir = "$env:USERPROFILE\.dotfiles"

Write-Host "Dotfiles CLI Bootstrap" -ForegroundColor Green

# Check for git
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Error: git is required but not installed" -ForegroundColor Red
    Write-Host "Install from https://git-scm.com/download/win" -ForegroundColor Yellow
    exit 1
}

# Check for Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js not found. Please install from https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

# Clone or update repository
if (Test-Path $DotfilesDir) {
    Write-Host "Updating existing dotfiles repository..." -ForegroundColor Yellow
    Set-Location $DotfilesDir
    git pull
} else {
    Write-Host "Cloning dotfiles repository..."
    git clone $RepoUrl $DotfilesDir
}

# Install dependencies locally (not globally)
Write-Host "📦 Installing dependencies..."
npm install

# Create CLI wrapper script if it doesn't exist
if (-not (Test-Path "dotfiles.ps1")) {
    @'
#!/usr/bin/env pwsh
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir
npx --yes tsx src/index.ts @args
'@ | Out-File -FilePath "dotfiles.ps1" -Encoding UTF8
}

# Add to PATH
if (-not (Test-Path $BinDir)) {
    New-Item -ItemType Directory -Path $BinDir | Out-Null
}

# Create symlink or copy wrapper
$WrapperPath = Join-Path $BinDir "dotfiles.ps1"
if (Test-Path $WrapperPath) {
    Remove-Item $WrapperPath -Force
}
Copy-Item "dotfiles.ps1" $WrapperPath

# Add to PATH if not already there
$CurrentPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($CurrentPath -notlike "*$BinDir*") {
    Write-Host "⚠️  Adding $BinDir to PATH..." -ForegroundColor Yellow
    [Environment]::SetEnvironmentVariable("Path", "$CurrentPath;$BinDir", "User")
}

# Run initial sync
Write-Host "🔄 Running initial sync..." -ForegroundColor Green
& "$DotfilesDir\dotfiles.ps1" sync

Write-Host "✅ Bootstrap complete!" -ForegroundColor Green
Write-Host "Restart your terminal to use 'dotfiles' command" -ForegroundColor Yellow
```

**Usage**:
```bash
# macOS/Linux
curl -fsSL https://raw.githubusercontent.com/user/dotfiles/main/scripts/bootstrap-unix.sh | bash -s -- https://github.com/user/dotfiles

# Windows PowerShell
iwr -useb https://raw.githubusercontent.com/user/dotfiles/main/scripts/bootstrap-windows.ps1 | iex -RepoUrl "https://github.com/user/dotfiles"
```

---

### 6. Version Detection and Comparison

**Decision**: Execute version check commands and parse with semver library

**Implementation Pattern**:
```typescript
// src/core/tool-manager.ts
import { execa } from 'execa';
import semver from 'semver';

export async function getInstalledVersion(
  tool: Tool
): Promise<string | null> {
  if (!tool.version_check) return null;
  
  try {
    const { stdout } = await execa('sh', ['-c', tool.version_check], {
      timeout: 5000,
    });
    
    // Extract version number from output (handles various formats)
    const versionMatch = stdout.match(/\d+\.\d+\.\d+/);
    return versionMatch ? versionMatch[0] : stdout.trim();
  } catch {
    return null; // Tool not installed
  }
}

export function shouldUpdate(
  installed: string | null,
  desired: string
): boolean {
  if (desired === 'latest') return false; // Always latest, don't update
  if (!installed) return true; // Not installed, need to install
  
  // Use semver for comparison if valid semver versions
  if (semver.valid(installed) && semver.valid(desired)) {
    return semver.lt(installed, desired);
  }
  
  // Fallback to string comparison
  return installed !== desired;
}
```

**Parallel Version Checking**:
```typescript
export async function checkAllTools(tools: Tool[]): Promise<Map<string, ToolStatus>> {
  const checks = tools.map(async (tool) => {
    const installed = await getInstalledVersion(tool);
    const needsUpdate = tool.version ? shouldUpdate(installed, tool.version) : false;
    
    return [tool.name, { installed, needsUpdate, compatible: isCompatible(tool) }] as const;
  });
  
  const results = await Promise.all(checks);
  return new Map(results);
}
```

---

### 7. Resumable Operations Pattern

**Decision**: Use state file with operation log for resume capability

**Pattern**:
```typescript
// src/core/sync-engine.ts
interface SyncState {
  operation_id: string;
  started_at: string;
  completed_steps: string[];
  failed_steps: Array<{ step: string; error: string }>;
  pending_steps: string[];
}

export class SyncEngine {
  private stateFile = '.dotfiles-sync-state.json';
  
  async sync(options: SyncOptions): Promise<SyncResult> {
    const state = await this.loadOrCreateState();
    
    try {
      // Resume from pending steps if interrupted
      const steps = state.pending_steps.length > 0 
        ? state.pending_steps 
        : this.generateSteps(options);
      
      for (const step of steps) {
        await this.executeStep(step);
        await this.markStepComplete(state, step);
      }
      
      await this.cleanupState();
      return { success: true, completed: state.completed_steps };
    } catch (error) {
      await this.saveState(state);
      throw new Error(`Sync interrupted. Run 'dotfiles sync' to resume.`);
    }
  }
}
```

**State File Location**: `.dotfiles-sync-state.json` in repository root

---

### 8. Configuration Schema Design

**Decision**: Keep separate arrays for tools, dotfiles, and scripts (current design)

**Rationale**:
- Optimizes for human readability (SC-007: "Configuration manifest is human-readable and can be edited directly")
- Simpler structure with less nesting (Constitution IV: YAGNI principle)
- Produces cleaner git diffs for collaboration
- Type-specific operations are more ergonomic in code
- The three types (tool, dotfile, script) are fixed by design, not extensible

**Schema Structure**:
```yaml
version: "1.0"

metadata:
  description: "My development environment"
  last_updated: "2025-10-19T10:00:00Z"

tools:
  - name: node
    platforms: [macos, linux]
    install:
      macos: "brew install node@18"
      linux: "curl -fsSL ... | sudo apt-get install nodejs"
    version: "18.16.0"

dotfiles:
  source_dir: "./dotfiles"
  files:
    - .bashrc
    - .vimrc

scripts:
  - name: backup-db
    source: "./scripts/backup-db.sh"
    target: "~/bin/backup-db"
```

**Comparison with Unified Dependencies Approach**:

| Aspect | Separate Arrays (Current) | Unified Dependencies |
|--------|---------------------------|---------------------|
| YAML Lines | ~5 per tool | ~8 per tool (+60% verbosity) |
| Readability | ✅ Excellent - Clear sections | ⚠️ Good - Requires reading type |
| Git Diffs | ✅ Clean, scannable | ⚠️ More lines, harder to scan |
| Query Code | Specific: `config.tools` | Generic: `config.dependencies.filter(...)` |
| Extensibility | Schema change needed | Easy - add new type |
| Type Safety | Direct types | Discriminated unions |

**When Unified Would Be Better**:
- Frequently querying across all dependency types
- Plugin-style extensibility (user-defined types)
- Complex inter-dependency relationships
- Audit trail requirements (per-item metadata critical)

**For This CLI**:
- ✅ Operations are type-specific (install tools, link dotfiles)
- ✅ Fixed set of 3 types (not extensible by users)
- ✅ No complex dependencies between items
- ✅ User readability is top priority (SC-007)

**Future Enhancement (Optional Metadata)**:
If per-item tracking becomes necessary, add optional `_metadata` field:
```typescript
interface Tool {
  name: string;
  // ... existing fields
  _metadata?: {
    created?: string;
    updated?: string;
    notes?: string;
  };
}
```

This preserves simplicity while enabling audit trail when needed.

**Alternative Considered**:
- **Unified dependencies array**: Valid for plugin systems, but adds unnecessary complexity for this use case
- **Rejected because**: Violates YAGNI, reduces readability, no clear benefit for fixed types

---

### 9. Tool Uninstall Strategy

**Decision**: Hybrid approach - infer uninstall commands from install commands, with optional explicit override

**Rationale**:
- 99% of package managers follow predictable patterns (`install` → `uninstall`, `apt-get install` → `apt-get remove`)
- Automatic inference reduces config verbosity (YAGNI principle)
- Optional explicit uninstall handles edge cases (custom scripts, complex cleanup)
- User doesn't have to specify uninstall for simple package manager installs

**Inference Patterns**:
```typescript
// Pattern 1: Generic (most package managers)
"brew install node"          → "brew uninstall node"
"npm install -g typescript"  → "npm uninstall -g typescript"
"pip install requests"       → "pip uninstall requests"

// Pattern 2: Package manager-specific (apt, yum, dnf)
"apt-get install vim"        → "apt-get remove vim"
"apt install docker"         → "apt remove docker"
"yum install git"            → "yum remove git"
```

**When to use explicit uninstall**:
- Custom installation scripts (not via package manager)
- Tools requiring cleanup beyond simple package removal
- Multiple steps needed for uninstall
- Package manager doesn't follow standard pattern

**Example (explicit uninstall)**:
```yaml
tools:
  - name: docker
    install:
      linux: "curl -fsSL https://get.docker.com | sh"
    uninstall:
      linux: "sudo apt-get remove docker-ce docker-ce-cli containerd.io && sudo rm -rf /var/lib/docker"
```

**Example (inferred uninstall)**:
```yaml
tools:
  - name: vim
    install:
      macos: "brew install vim"
      linux: "sudo apt-get install vim"
    # uninstall: automatically inferred
    #   macos: "brew uninstall vim"
    #   linux: "sudo apt-get remove vim"
```

**User experience**:
```bash
# Remove tool from config.yaml only
dotfiles tool remove kubectl
✓ Tool 'kubectl' removed from configuration

# Remove from config AND uninstall from machine
dotfiles tool remove kubectl --uninstall
⚠️  About to uninstall: brew uninstall kubectl
Proceed? (y/n): y
✓ Tool uninstalled successfully
✓ Tool 'kubectl' removed from configuration
```

**Constitutional Compliance**:
- ✅ Constitution IV (YAGNI): Inference reduces unnecessary config
- ✅ Constitution II (UX): Clear prompts before destructive uninstall
- ✅ Constitution V (Safety): Confirms before removing tools

**Alternative Considered**:
- **Always require explicit uninstall**: Rejected - too verbose, violates DRY principle
- **Never support uninstall**: Rejected - users need cleanup capability (FR-004)
- **Parse package manager from install command**: Rejected - fragile, many edge cases

---

## Technology Stack Summary

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Language | TypeScript | 5.3+ | Type-safe CLI development |
| Runtime | Node.js | 18+ | JavaScript runtime |
| CLI Framework | Commander.js | 11+ | Command-line interface |
| Testing | Vitest | 1.0+ | Unit & integration tests |
| Linting | Biome.js | 1.4+ | Code quality & formatting |
| YAML Parsing | js-yaml | 4.1+ | Configuration file parsing |
| Validation | Zod | 3.22+ | Schema validation |
| Process Execution | execa | 8.0+ | Cross-platform commands |
| Version Parsing | semver | 7.5+ | Semantic version comparison |
| Prompts | inquirer | 9.2+ | Interactive user input |
| Terminal Styling | chalk | 5.3+ | Colored output |
| Symlink Management | GNU Stow | 2.3+ | Dotfile linking (external) |

**Development Dependencies**:
- @types/node, @types/js-yaml, @types/inquirer (TypeScript definitions)
- vitest (testing framework)
- @biomejs/biome (linting & formatting)
- tsx (TypeScript execution for development)

---

## Risk Assessment

| Risk | Mitigation |
|------|-----------|
| STOW not available on Windows | Provide fallback PowerShell symlink implementation |
| Tool installation commands vary widely | Explicit manifest commands; no auto-detection |
| Network failures during bootstrap | Implement retry logic with exponential backoff |
| Version parsing inconsistencies | Combine semver + regex fallback patterns |
| Permission issues for symlinks (Windows) | Detect and prompt for admin elevation if needed |
| Large number of parallel installs overwhelm system | Limit concurrency to 10 parallel operations |

---

**Phase 0 Complete**: All technical unknowns resolved. Ready for Phase 1 (Design & Contracts).

