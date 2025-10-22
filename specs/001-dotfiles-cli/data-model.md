# Data Model: Dotfiles CLI

**Phase**: 1 - Design & Contracts  
**Date**: October 19, 2025  
**Source**: Derived from spec.md Key Entities

## Entity Definitions

### 1. ConfigManifest

**Purpose**: Root configuration object representing the entire development environment setup

**TypeScript Definition**:
```typescript
interface ConfigManifest {
  version: string;           // Manifest schema version (e.g., "1.0")
  tools: Tool[];            // Registered tools to install/manage
  dotfiles: DotfilesConfig; // Dotfile configuration
  scripts: Script[];        // Custom scripts to deploy
  metadata?: {              // Optional metadata
    last_updated?: string;
    description?: string;
  };
}
```

**Zod Schema**:
```typescript
export const ConfigManifestSchema = z.object({
  version: z.string().regex(/^\d+\.\d+$/, 'Version must be in format X.Y'),
  tools: z.array(ToolSchema),
  dotfiles: DotfilesConfigSchema,
  scripts: z.array(ScriptSchema),
  metadata: z.object({
    last_updated: z.string().datetime().optional(),
    description: z.string().optional(),
  }).optional(),
});
```

**Storage**: YAML file at repository root (`config.yaml`)

**Validation Rules**:
- Version must match semver format (major.minor)
- At least one of tools, dotfiles, or scripts must be non-empty
- Tool names must be unique within tools array
- Script names must be unique within scripts array

**Example**:
```yaml
version: "1.0"
metadata:
  description: "My development environment"
  last_updated: "2025-10-19T10:00:00Z"

tools:
  - name: node
    # ... (see Tool entity)

dotfiles:
  # ... (see DotfilesConfig entity)

scripts:
  - name: backup-db
    # ... (see Script entity)
```

---

### 2. Tool

**Purpose**: Represents a development tool/application to be installed across machines

**TypeScript Definition**:
```typescript
interface Tool {
  name: string;                          // Unique tool identifier
  platforms?: Platform[];                // Supported platforms (omit for cross-platform)
  install: Record<Platform, string>;     // Installation commands per platform
  uninstall?: Record<Platform, string>;  // Optional uninstall commands (inferred if omitted)
  version_check?: string;                // Command to check installed version
  version?: string | 'latest';           // Desired version or 'latest'
  description?: string;                  // Human-readable description
}

type Platform = 'macos' | 'linux' | 'windows';
```

**Zod Schema**:
```typescript
const PlatformEnum = z.enum(['macos', 'linux', 'windows']);

export const ToolSchema = z.object({
  name: z.string().min(1, 'Tool name required'),
  platforms: z.array(PlatformEnum).optional(),
  install: z.record(PlatformEnum, z.string()).refine(
    (data) => Object.keys(data).length > 0,
    'At least one platform install command required'
  ),
  uninstall: z.record(PlatformEnum, z.string()).optional(),
  version_check: z.string().optional(),
  version: z.union([
    z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be semver'),
    z.literal('latest')
  ]).optional(),
  description: z.string().optional(),
});
```

**Attributes**:
- **name**: Tool identifier (e.g., "node", "vim", "docker")
- **platforms**: Optional array limiting tool to specific platforms. Omitting means cross-platform.
- **install**: Map of platform to installation command. Must include command for each supported platform.
- **uninstall**: Optional map of platform to uninstall command. If omitted, inferred from install command (see Uninstall Inference below).
- **version_check**: Optional command to detect installed version (e.g., "node --version")
- **version**: Optional desired version (semver string) or "latest". Omitting means no version tracking.
- **description**: Optional human-readable description for documentation

**Uninstall Command Handling**:

The CLI supports automatic uninstallation of tools via `dotfiles tool remove <name> --uninstall`. Uninstall commands are determined using a hybrid approach:

1. **Explicit uninstall command** (if provided in config):
```yaml
tools:
  - name: docker
    install:
      linux: "curl -fsSL https://get.docker.com | sh"
    uninstall:
      linux: "sudo apt-get remove docker-ce docker-ce-cli"
```

2. **Inferred from install command** (automatic for 99% of tools):
```typescript
// Inference logic
function inferUninstall(installCmd: string): string {
  // Simple pattern replacement
  return installCmd
    .replace(/\binstall\b/g, 'uninstall')  // brew install → brew uninstall
    .replace(/\badd\b/g, 'remove');         // apt-add → apt-remove
}

// Examples:
// "brew install node"           → "brew uninstall node"
// "apt-get install vim"         → "apt-get uninstall vim"  
// "npm install -g typescript"   → "npm uninstall -g typescript"
```

3. **Package manager-specific handling**:
```typescript
// For known package managers with different uninstall commands
const PM_UNINSTALL_MAP = {
  'apt-get install': 'apt-get remove',
  'apt install': 'apt remove',
  'yum install': 'yum remove',
  'dnf install': 'dnf remove',
};

function inferUninstall(installCmd: string): string {
  // Check known patterns first
  for (const [install, uninstall] of Object.entries(PM_UNINSTALL_MAP)) {
    if (installCmd.includes(install)) {
      return installCmd.replace(install, uninstall);
    }
  }
  
  // Fall back to simple replacement
  return installCmd.replace(/\binstall\b/g, 'uninstall');
}
```

**When to use explicit uninstall**:
- Custom installation scripts (not via package manager)
- Tools requiring special cleanup steps
- Platform-specific uninstall procedures
- When package manager uses different command (e.g., `apt-get install` → `apt-get remove`)

**User experience**:
```bash
# Automatic inference (most tools)
dotfiles tool remove vim --uninstall
# Infers: brew uninstall vim (from "brew install vim")

# Explicit uninstall (custom script)
dotfiles tool remove docker --uninstall
# Uses: sudo apt-get remove docker-ce (from config.yaml)

# Remove from config only (no uninstall)
dotfiles tool remove kubectl
# Only removes from config.yaml, notifies user
```

**State Transitions**:
```
Not Installed → Installing → Installed
Installed → Updating → Installed (if version mismatch detected)
Installed → Uninstalling → Not Installed (via offboard command)
```

**Validation Rules**:
- **Name must be unique across all tools in manifest** (enforced by Zod schema refinement)
- If platforms specified, install commands must exist for those platforms (enforced by Zod refinement)
- Version check command should output parseable version string (validated at runtime)
- Semver versions must be valid (x.y.z format) or "latest" (enforced by Zod regex)

**Uniqueness Enforcement**:
```typescript
// Zod schema validation (automatic on config load)
ConfigManifestSchema.refine(
  (data) => {
    const toolNames = data.tools.map(t => t.name);
    return toolNames.length === new Set(toolNames).size;
  },
  { message: 'Tool names must be unique', path: ['tools'] }
)

// CLI command validation (explicit check before adding)
if (config.tools.find(t => t.name === newName)) {
  throw new UserError('Tool already exists');
}
```

**Example**:
```yaml
# Example 1: Automatic uninstall (via inference)
- name: node
  platforms: [macos, linux]
  install:
    macos: "brew install node@18"
    linux: "sudo apt-get install nodejs"
  # uninstall: not specified, will infer:
  #   macos: "brew uninstall node@18"
  #   linux: "sudo apt-get remove nodejs"
  version_check: "node --version"
  version: "18.16.0"
  description: "JavaScript runtime"

# Example 2: Explicit uninstall (custom cleanup)
- name: docker
  platforms: [linux]
  install:
    linux: "curl -fsSL https://get.docker.com | sh"
  uninstall:
    linux: "sudo apt-get remove docker-ce docker-ce-cli containerd.io && sudo rm -rf /var/lib/docker"
  version_check: "docker --version"
  version: latest
  description: "Container runtime (custom install script)"

# Example 3: Simple package manager install (auto-infers)
- name: vim
  install:
    macos: "brew install vim"
    linux: "sudo apt-get install vim"
    windows: "choco install vim"
  # uninstall: inferred automatically
  version_check: "vim --version | head -n1"
  version: latest
```

---

### 3. DotfilesConfig

**Purpose**: Configuration for dotfile management via STOW

**TypeScript Definition**:
```typescript
interface DotfilesConfig {
  source_dir: string;     // Directory containing dotfiles (relative to repo root)
  files: string[];        // List of dotfiles to manage
  stow_options?: string[]; // Optional STOW command flags
}
```

**Zod Schema**:
```typescript
export const DotfilesConfigSchema = z.object({
  source_dir: z.string().default('./dotfiles'),
  files: z.array(z.string()).min(1, 'At least one dotfile required'),
  stow_options: z.array(z.string()).optional(),
});
```

**Attributes**:
- **source_dir**: Path to directory containing dotfiles (STOW package directory)
- **files**: Array of dotfile paths relative to source_dir
- **stow_options**: Optional additional flags for STOW command (e.g., ["--no-folding"])

**Example**:
```yaml
dotfiles:
  source_dir: "./dotfiles"
  files:
    - .bashrc
    - .vimrc
    - .gitconfig
    - .config/nvim/init.vim
  stow_options:
    - "--no-folding"  # Prevent directory folding
```

**Storage Structure** (STOW-compatible):
```
dotfiles/           # source_dir
├── .bashrc         # Symlinked to ~/.bashrc
├── .vimrc          # Symlinked to ~/.vimrc
└── .config/        # Nested directories supported
    └── nvim/
        └── init.vim # Symlinked to ~/.config/nvim/init.vim
```

---

### 4. Dotfile (Runtime State)

**Purpose**: Runtime representation of a managed dotfile with symlink information

**TypeScript Definition**:
```typescript
interface Dotfile {
  repo_path: string;      // Path in repository (e.g., "dotfiles/.bashrc")
  target_path: string;    // Symlink destination (e.g., "/home/user/.bashrc")
  is_linked: boolean;     // Current link status
  conflict?: string;      // Conflict description if exists
  last_modified?: Date;   // Last modification timestamp
}
```

**Attributes**:
- **repo_path**: Absolute path to file in repository
- **target_path**: Absolute path where symlink should exist
- **is_linked**: Boolean indicating if symlink currently exists and is valid
- **conflict**: Description if existing file/link conflicts with desired state
- **last_modified**: Timestamp of last file modification

**State Transitions**:
```
Unlinked → Linking → Linked
Linked → Conflict Detected → Awaiting User Resolution → Linked
Linked → Unlinking → Unlinked (via offboard)
Linked → Broken Link Detected → Relinking → Linked
```

**Not Persisted**: This is runtime state, not stored in config.yaml

---

### 5. Script

**Purpose**: Custom automation script to be deployed across machines

**TypeScript Definition**:
```typescript
interface Script {
  name: string;           // Unique script identifier
  source: string;         // Path to script in repository
  target: string;         // Deployment location on machine
  executable?: boolean;   // Whether to set executable permission
  platforms?: Platform[]; // Optional platform constraints
  description?: string;   // Human-readable description
}
```

**Zod Schema**:
```typescript
export const ScriptSchema = z.object({
  name: z.string().min(1, 'Script name required'),
  source: z.string().min(1, 'Source path required'),
  target: z.string().min(1, 'Target path required'),
  executable: z.boolean().default(true),
  platforms: z.array(PlatformEnum).optional(),
  description: z.string().optional(),
});
```

**Attributes**:
- **name**: Script identifier (e.g., "backup-db", "deploy-app")
- **source**: Path to script file in repository (relative to repo root)
- **target**: Destination path on machine (supports ~ for home directory)
- **executable**: Whether to chmod +x after copying (default: true)
- **platforms**: Optional platform constraints (omit for cross-platform)
- **description**: Optional description

**Validation Rules**:
- **Name must be unique across all scripts** (enforced by Zod schema refinement)
- Source file must exist in repository (future: FE-001)
- Target path must be absolute or use ~ prefix (enforced by Zod regex)

**Uniqueness Enforcement**:
```typescript
// Zod schema validation (automatic on config load)
ConfigManifestSchema.refine(
  (data) => {
    const scriptNames = data.scripts.map(s => s.name);
    return scriptNames.length === new Set(scriptNames).size;
  },
  { message: 'Script names must be unique', path: ['scripts'] }
)

// CLI command validation (explicit check before adding)
if (config.scripts.find(s => s.name === newName)) {
  throw new UserError('Script already exists');
}
```

**Duplicate Detection**:
- Detected when loading config.yaml (Zod validation)
- Detected when adding script via CLI (pre-save check)
- Provides clear error with conflicting script names

**Example**:
```yaml
scripts:
  - name: backup-db
    source: "./scripts/backup-db.sh"
    target: "~/bin/backup-db"
    executable: true
    platforms: [macos, linux]
    description: "Database backup utility"
  
  - name: sync-notes
    source: "./scripts/sync-notes.ps1"
    target: "C:\\Users\\<user>\\bin\\sync-notes.ps1"
    executable: false
    platforms: [windows]
```

**State Transitions**:
```
Not Deployed → Deploying → Deployed
Deployed → Updating → Deployed (if source modified)
Deployed → Removing → Not Deployed (via removal from manifest)
```

---

### 6. Runtime Platform Detection (Not Persisted)

**Purpose**: Detect current machine's platform and capabilities on-demand

**TypeScript Functions** (not interfaces - no persistence):
```typescript
// src/core/platform.ts

/**
 * Detect current platform
 * Called on-demand, not cached
 */
export function getCurrentPlatform(): Platform {
  return detectPlatform();
}

/**
 * Get machine identifier (hostname)
 */
export function getMachineId(): string {
  return os.hostname();
}

/**
 * Get OS version string
 */
export function getOSVersion(): string {
  return `${os.type()} ${os.release()}`;
}
```

**YAGNI Simplification**: 
- ❌ **Removed**: MachineProfile persistence (was in .dotfiles-machine-state.json)
- ❌ **Removed**: installed_tools caching
- ❌ **Removed**: last_sync tracking
- ✅ **Kept**: Platform detection (on-demand)
- ✅ **Kept**: SyncState (for resume capability - see next section)

**Rationale**:
- Platform detection is cheap (milliseconds) - no need to cache
- Tool versions can be checked on-demand (< 5 sec total per Constitution VI)
- last_sync not required by any functional requirement
- Simpler: No file I/O for machine state, one less state file to manage

**Constitutional Compliance**:
- ✅ Constitution IV (YAGNI): Don't cache what we can compute cheaply
- ✅ Constitution I (Quality): Less code = fewer bugs
- ✅ Constitution VI (Performance): Version checks still < 5 sec total (parallelized)

---

### 7. SyncState (Resume Capability) - Simplified

**Purpose**: Track sync operation progress for resumability (FR-013)

**TypeScript Definition** (Simplified):
```typescript
interface SyncState {
  started_at: Date;                        // Start timestamp
  completed: string[];                     // Completed item names: ["node", "vim", ".bashrc"]
  failed: Array<{ item: string; error: string }>; // Failed items with errors
}
```

**YAGNI Simplification**:
- ❌ **Removed**: operation_id (not needed, can use timestamp)
- ❌ **Removed**: Complex SyncStep with type/timestamp (just store item names)
- ❌ **Removed**: pending_steps (can compute from config vs completed)
- ❌ **Removed**: recoverable flag (all failures are retryable in idempotent sync)
- ✅ **Kept**: completed list (for skipping already-done items)
- ✅ **Kept**: failed list (for summary reporting)

**Simplified Logic**:
```typescript
// Check if already completed
if (state.completed.includes(toolName)) {
  logger.info(`Tool ${toolName} already installed (from previous attempt)`);
  return;
}

// After successful install
state.completed.push(toolName);
await saveState(state);

// After failure
state.failed.push({ item: toolName, error: error.message });
await saveState(state);
```

**Storage**: Stored locally in `.dotfiles-sync-state.json` during sync only

**Lifecycle**:
1. Created at sync start (if not resuming)
2. Loaded if previous sync was interrupted
3. Updated after each item (success or failure)
4. Deleted on successful completion

**Example State File**:
```json
{
  "started_at": "2025-10-19T10:00:00Z",
  "completed": ["node", "vim", ".bashrc", ".vimrc"],
  "failed": [
    { "item": "docker", "error": "Permission denied" }
  ]
}
```

**Benefits**:
- ✅ Simpler structure (fewer nested objects)
- ✅ Easier to serialize/deserialize
- ✅ Faster to implement
- ✅ Still enables resume capability (FR-013)

**Constitutional Compliance**:
- ✅ Constitution IV (YAGNI): Minimal state, maximum simplicity
- ✅ Constitution V (Resilience): Maintains resume capability

---

## Entity Relationships (Simplified)

```
ConfigManifest (1) ─── (*) Tool
ConfigManifest (1) ─── (1) DotfilesConfig  
ConfigManifest (1) ─── (*) Script

DotfilesConfig (1) ─── (*) Dotfile [Runtime, not persisted]

SyncState [Runtime, temporary file during active sync only]
```

**Diagram**:
```
┌─────────────────┐
│ ConfigManifest  │ (Persisted in git: config.yaml)
│  - version      │
│  - metadata     │
│  - tools []     │
│  - dotfiles {}  │
│  - scripts []   │
└────────┬────────┘
         │
         ├──────┬──────────┬──────────┐
         │      │          │          │
     ┌───▼──┐ ┌▼─────────┐ ┌▼──────┐ │
     │ Tool │ │Dotfiles  │ │Script │ │
     │      │ │Config    │ │       │ │
     └──────┘ └────┬─────┘ └───────┘ │
                   │                  │
              ┌────▼─────┐            │
              │ Dotfile  │ (Runtime)  │
              └──────────┘            │
                                      │
┌─────────────────────────────────────▼┐
│ SyncState (Temporary, during sync)   │
│  - started_at                        │
│  - completed []                      │
│  - failed []                         │
│                                      │
│ File: .dotfiles-sync-state.json      │
│ (Created during sync, deleted after) │
└──────────────────────────────────────┘

Platform Detection (On-Demand, Not Persisted)
  - getCurrentPlatform()
  - getMachineId()
  - getOSVersion()
```

**YAGNI Simplification Applied**:
- ❌ **Removed**: MachineProfile entity (was over-engineered caching)
- ❌ **Removed**: .dotfiles-machine-state.json file
- ✅ **Simplified**: Platform info detected on-demand when needed
- ✅ **Simplified**: Only one state file (.dotfiles-sync-state.json) for resume capability

---

## Validation & Constraints

### Cross-Entity Validation

All validation rules are enforced at **multiple layers** for defense-in-depth:

1. **Zod Schema Validation** (automatic on config load)
2. **CLI Command Validation** (explicit checks before operations)
3. **Runtime Validation** (during sync/install operations)

#### 1. Uniqueness Constraints (Zod + CLI)

**Tool Names**:
```typescript
// Layer 1: Zod schema refinement
ConfigManifestSchema.refine(
  (data) => {
    const toolNames = data.tools.map(t => t.name);
    return toolNames.length === new Set(toolNames).size;
  },
  { message: 'Tool names must be unique', path: ['tools'] }
)

// Layer 2: CLI pre-check
if (config.tools.find(t => t.name === name)) {
  throw new UserError(`Tool '${name}' already exists`);
}
```

**Script Names**:
```typescript
// Layer 1: Zod schema refinement
ConfigManifestSchema.refine(
  (data) => {
    const scriptNames = data.scripts.map(s => s.name);
    return scriptNames.length === new Set(scriptNames).size;
  },
  { message: 'Script names must be unique', path: ['scripts'] }
)

// Layer 2: CLI pre-check
if (config.scripts.find(s => s.name === name)) {
  throw new UserError(`Script '${name}' already exists`);
}
```

**Error Examples**:
```bash
# Duplicate via CLI
$ dotfiles tool add node
❌ Tool 'node' already exists

# Duplicate via manual edit
$ dotfiles sync
❌ Configuration validation failed
  1. tools: Tool names must be unique
     Found duplicates: node appears 2 times
```

#### 2. Platform Consistency (Zod)

If a Tool specifies platforms, its install commands must include all specified platforms:

```typescript
ToolSchema.refine(
  (data) => {
    if (data.platforms && data.platforms.length > 0) {
      return data.platforms.every(p => p in data.install);
    }
    return true;
  },
  {
    message: 'Install commands must be provided for all specified platforms',
    path: ['install']
  }
)
```

**Error Example**:
```yaml
# Invalid: platforms includes 'linux' but no linux install command
tools:
  - name: vim
    platforms: [macos, linux]
    install:
      macos: "brew install vim"
      # Missing: linux install command
```
```bash
$ dotfiles sync
❌ Configuration validation failed
  1. tools[0].install: Install commands must be provided for all specified platforms
     Missing: linux
```

#### 3. File Existence (Future: FE-001)

Script source paths must exist in repository (planned for v1.1):

```typescript
// Future enhancement
for (const script of config.scripts) {
  if (!fs.existsSync(path.join(repoRoot, script.source))) {
    warnings.push({
      message: `Script source not found: ${script.source}`,
      path: `scripts[${index}].source`,
    });
  }
}
```

#### 4. Version Format (Zod)

Tool versions must be valid semver or "latest":

```typescript
const VersionSchema = z.union([
  z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be semver (x.y.z)'),
  z.literal('latest')
]);
```

**Error Example**:
```yaml
tools:
  - name: node
    version: "18.16"  # Invalid: missing patch version
```
```bash
❌ Configuration validation failed
  1. tools[0].version: Version must be semver (x.y.z)
     Got: "18.16"
```

#### 5. Path Safety (Zod)

Dotfile and Script paths must not contain directory traversal patterns:

```typescript
ScriptSchema = z.object({
  source: z.string().refine(
    (path) => !path.includes('..'),
    'Source path cannot contain parent directory references'
  ),
  target: z.string().refine(
    (path) => path.startsWith('~') || path.startsWith('/'),
    'Target must be absolute path or use ~ for home directory'
  ),
})
```

**Error Example**:
```yaml
scripts:
  - name: hack
    source: "../../etc/passwd"  # Blocked!
```
```bash
❌ Configuration validation failed
  1. scripts[0].source: Source path cannot contain parent directory references
```

#### 6. YAML Structure (Zod)

At least one of tools, dotfiles, or scripts must be non-empty:

```typescript
ConfigManifestSchema.refine(
  (data) => {
    return data.tools.length > 0 || 
           data.dotfiles.files.length > 0 || 
           data.scripts.length > 0;
  },
  'Configuration must include at least one tool, dotfile, or script'
)
```

### Validation Timing

| Operation | Validates | Layer |
|-----------|----------|-------|
| `dotfiles config validate` | Full schema + cross-entity | Zod |
| `dotfiles tool add <name>` | Name uniqueness pre-save | CLI |
| `dotfiles script add <name>` | Name uniqueness pre-save | CLI |
| `dotfiles sync` | Full schema before sync | Zod |
| Loading config.yaml | Full schema always | Zod |
| Manual YAML edit → git commit | None (caught on next command) | - |

### Error Message Quality

Following Constitution II (UX Consistency), all validation errors provide:
1. **What failed**: Specific field and constraint
2. **Why it failed**: Current value vs expected format
3. **How to fix**: Actionable suggestion

Example:
```bash
❌ Tool 'docker' already exists

Suggestion: Use a different name or remove the existing tool:
  dotfiles tool remove docker

For more help, run: dotfiles tool --help
```

### State Invariants

1. **Dotfile Symlinks**: A Dotfile is_linked=true ⟺ valid symlink exists at target_path
2. **Tool Installation**: InstalledTool exists in MachineProfile ⟺ tool is actually installed and detectable
3. **Sync Atomicity**: If SyncState exists, MachineProfile.last_sync represents previous successful sync, not current attempt

---

**Phase 1 Data Model Complete**: All entities defined with TypeScript types, Zod schemas, and validation rules.

