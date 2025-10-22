# CLI Command Contracts

**Purpose**: Define the interface contract for all dotfiles CLI commands  
**Date**: October 19, 2025

## Command Structure

All commands follow the pattern: `dotfiles <command> [subcommand] [options] [arguments]`

### Global Options

Available on all commands:

| Option | Short | Type | Description |
|--------|-------|------|-------------|
| `--help` | `-h` | boolean | Display help for command |
| `--version` | `-v` | boolean | Display CLI version |
| `--json` | `-j` | boolean | Output in JSON format (machine-readable) |
| `--verbose` | | boolean | Enable verbose logging |
| `--quiet` | `-q` | boolean | Suppress non-error output |

### Exit Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 0 | Success | Operation completed successfully |
| 1 | User Error | Invalid arguments, file not found, user cancellation |
| 2 | System Error | Network failure, permission denied, external command failed |
| 3 | Configuration Error | Invalid config.yaml, schema validation failed |

---

## Commands

### 1. dotfiles bootstrap

**Purpose**: Bootstrap dotfiles CLI on a fresh machine  
**Priority**: P1 (User Story 1)

**Usage**:
```bash
dotfiles bootstrap [repository-url] [options]
```

**Arguments**:
| Argument | Required | Description |
|----------|----------|-------------|
| `repository-url` | No* | Git repository URL (*prompted if omitted) |

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--dir <path>` | string | `~/.dotfiles` | Installation directory |
| `--no-sync` | boolean | false | Skip initial sync after bootstrap |
| `--dry-run` | boolean | false | Preview actions without executing |

**Output** (Human-readable):
```
🚀 Dotfiles CLI Bootstrap

✓ Checking prerequisites...
  - Git: ✓ Found (v2.42.0)
  - Node.js: ✓ Found (v18.16.0)
  - STOW: ✓ Found (v2.3.1)

✓ Cloning repository...
  Repository: https://github.com/user/dotfiles
  Directory: /Users/user/.dotfiles

✓ Installing CLI...
  npm install -g .

✓ Running initial sync...
  [See sync output]

✅ Bootstrap complete!

Next steps:
  1. Edit configuration: vim ~/.dotfiles/config.yaml
  2. Sync to another machine: dotfiles sync
```

**Output** (JSON):
```json
{
  "success": true,
  "repository": "https://github.com/user/dotfiles",
  "directory": "/Users/user/.dotfiles",
  "cli_version": "1.0.0",
  "prerequisites": {
    "git": { "installed": true, "version": "2.42.0" },
    "node": { "installed": true, "version": "18.16.0" },
    "stow": { "installed": true, "version": "2.3.1" }
  },
  "initial_sync": {
    "tools_installed": 5,
    "dotfiles_linked": 10,
    "scripts_deployed": 2
  }
}
```

**Errors**:
- Exit 1: Repository URL invalid or not provided
- Exit 2: Git/Node.js not installed, network failure, permission denied
- Exit 3: Repository doesn't contain valid config.yaml

**Acceptance Criteria** (FR-001):
- Script accessible via GitHub raw URL
- Installs CLI and runs initial sync
- Handles partial existing configurations (FR-009)

---

### 2. dotfiles sync

**Purpose**: Synchronize tools, dotfiles, and scripts to current machine  
**Priority**: P2 (User Stories 2, 3, 5)

**Usage**:
```bash
dotfiles sync [options]
```

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--dry-run` | boolean | false | Preview changes without applying (FR-015) |
| `--force` | boolean | false | Skip confirmation prompts |
| `--resume` | boolean | false | Resume interrupted sync |
| `--tools-only` | boolean | false | Sync only tools |
| `--dotfiles-only` | boolean | false | Sync only dotfiles |
| `--scripts-only` | boolean | false | Sync only scripts |

**Output** (Human-readable):
```
🔄 Syncing Development Environment

Platform: macOS (darwin 14.1)
Config: /Users/user/.dotfiles/config.yaml

📦 Tools (5 total, 2 need updates)
  ✓ node@18.16.0 - Already installed
  ⬇ vim - Installing latest...
  ✓ vim - Installed successfully
  ⚠ docker - Skipped (Linux only)
  
⚙️  Dotfiles (10 total, 3 new)
  ✓ .bashrc - Already linked
  🔗 .vimrc - Creating symlink...
  ⚠ .gitconfig - Conflict detected
    Existing file: /Users/user/.gitconfig
    Options: [B]ackup and replace, [M]erge, [S]kip
  > B
  ✓ .gitconfig - Backed up to .gitconfig.bak, symlink created

📜 Scripts (2 total, 1 new)
  ✓ backup-db - Already deployed
  📝 sync-notes - Deploying to ~/bin/sync-notes...
  ✓ sync-notes - Deployed successfully

✅ Sync complete!
  Tools: 4 installed, 1 skipped
  Dotfiles: 10 linked, 1 backed up
  Scripts: 2 deployed
  
Time elapsed: 1m 32s
```

**Output** (JSON):
```json
{
  "success": true,
  "timestamp": "2025-10-19T10:30:00Z",
  "platform": "macos",
  "tools": {
    "total": 5,
    "installed": 4,
    "updated": 1,
    "skipped": 1,
    "failed": 0,
    "details": [
      { "name": "node", "action": "none", "version": "18.16.0" },
      { "name": "vim", "action": "installed", "version": "latest" },
      { "name": "docker", "action": "skipped", "reason": "platform_incompatible" }
    ]
  },
  "dotfiles": {
    "total": 10,
    "linked": 10,
    "conflicts": 1,
    "details": [
      { "file": ".bashrc", "action": "none", "status": "already_linked" },
      { "file": ".vimrc", "action": "linked", "status": "success" },
      { "file": ".gitconfig", "action": "backed_up_and_linked", "backup": ".gitconfig.bak" }
    ]
  },
  "scripts": {
    "total": 2,
    "deployed": 2,
    "details": [
      { "name": "backup-db", "action": "none", "status": "already_deployed" },
      { "name": "sync-notes", "action": "deployed", "target": "/Users/user/bin/sync-notes" }
    ]
  },
  "duration_ms": 92000
}
```

**Errors**:
- Exit 1: User cancelled conflict resolution
- Exit 2: Tool installation failed, network failure, STOW command failed
- Exit 3: config.yaml invalid or not found

**Acceptance Criteria**:
- FR-002: Dotfiles synced via symlinks
- FR-005: Tools installed at specified versions
- FR-008: Scripts deployed to target locations
- FR-012: Clear feedback during operations
- FR-013: Resumable on interruption
- FR-015: Dry-run mode supported

---

### 3. dotfiles tool

**Purpose**: Manage tool onboarding and offboarding  
**Priority**: P2 (User Story 2), P3 (User Story 4)

**Subcommands**:

#### 3.1 dotfiles tool add

**Usage**:
```bash
dotfiles tool add <name> [options]
```

**Arguments**:
| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Tool name/identifier |

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--install <cmd>` | string | - | Installation command (prompted if omitted) |
| `--version <ver>` | string | latest | Desired version or "latest" |
| `--version-check <cmd>` | string | - | Version check command |
| `--platform <plat>` | string[] | [] | Platform constraints (macos, linux, windows) |
| `--detect` | boolean | false | Auto-detect installed version |

**Interactive Prompt Flow** (if --install omitted):
```
Tool name: node

Platform support: 
  [ ] macOS
  [ ] Linux  
  [ ] Windows
  [x] All platforms

Installation command (macOS): brew install node@18
Installation command (Linux): curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs

Version check command [node --version]: 
Desired version [latest]: 18.16.0

✓ Tool configuration:
  Name: node
  Platforms: macos, linux
  Version: 18.16.0
  
Add this tool? (y/n): y
```

**Output**:
```
✅ Tool 'node' added to configuration

Next steps:
  1. Commit changes: git add config.yaml && git commit -m "Add node tool"
  2. Push to remote: git push
  3. Sync on other machines: dotfiles sync
```

**Errors**:
- Exit 1: Tool name already exists, user cancelled
- Exit 3: Invalid config.yaml format

**Acceptance Criteria** (FR-003):
- Tool registered with install commands, version, and platform constraints

#### 3.2 dotfiles tool remove

**Usage**:
```bash
dotfiles tool remove <name> [options]
```

**Arguments**:
| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Tool name to remove |

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--uninstall` | boolean | false | Also uninstall from current machine |
| `--force` | boolean | false | Skip confirmation |

**Output**:
```
⚠ Remove tool 'docker' from configuration?
  This will remove it from all machines on next sync.
  
Uninstall from current machine? (y/n): n

✓ Tool 'docker' removed from configuration

Next steps:
  1. Commit changes: git add config.yaml && git commit -m "Remove docker tool"
  2. Push and sync on other machines
```

**Acceptance Criteria** (FR-004):
- Tool removed from configuration
- Optional local uninstall

#### 3.3 dotfiles tool list

**Usage**:
```bash
dotfiles tool list [options]
```

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--status` | boolean | false | Show installation status |

**Output**:
```
📦 Managed Tools (5 total)

NAME      VERSION    PLATFORMS       STATUS
node      18.16.0    macos, linux    ✓ Installed (18.16.0)
vim       latest     all             ✓ Installed (9.0)
docker    latest     linux           ⚠ Not compatible (current: macos)
git       2.42.0     all             ✓ Installed (2.42.0)
kubectl   latest     all             ✗ Not installed
```

---

### 4. dotfiles dotfile

**Purpose**: Manage individual dotfile linking  
**Priority**: P2 (User Story 3)

**Subcommands**:

#### 4.1 dotfiles dotfile link

**Usage**:
```bash
dotfiles dotfile link <file> [options]
```

**Arguments**:
| Argument | Required | Description |
|----------|----------|-------------|
| `file` | Yes | Dotfile path (relative to dotfiles dir) |

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--force` | boolean | false | Overwrite existing file |
| `--backup` | boolean | true | Backup existing file |

**Output**:
```
🔗 Linking dotfile: .vimrc

Source: /Users/user/.dotfiles/dotfiles/.vimrc
Target: /Users/user/.vimrc

⚠ File already exists at target
  Backup to .vimrc.bak? (y/n): y

✓ Existing file backed up
✓ Symlink created successfully
```

#### 4.2 dotfiles dotfile unlink

**Usage**:
```bash
dotfiles dotfile unlink <file> [options]
```

**Output**:
```
🔓 Unlinking dotfile: .vimrc

✓ Symlink removed
  Original file available at: /Users/user/.dotfiles/dotfiles/.vimrc
```

#### 4.3 dotfiles dotfile list

**Usage**:
```bash
dotfiles dotfile list [options]
```

**Output**:
```
⚙️  Managed Dotfiles (10 total)

FILE                    STATUS
.bashrc                 ✓ Linked
.vimrc                  ✓ Linked
.gitconfig              ⚠ Conflict (file exists)
.config/nvim/init.vim   ✗ Not linked
```

---

### 5. dotfiles script

**Purpose**: Manage custom script deployment  
**Priority**: P3 (User Story 5)

**Subcommands**:

#### 5.1 dotfiles script add

**Usage**:
```bash
dotfiles script add <name> --source <path> --target <path> [options]
```

**Arguments**:
| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Script identifier |

**Options**:
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--source <path>` | string | required | Source file in repository |
| `--target <path>` | string | required | Deployment target path |
| `--executable` | boolean | true | Make executable after deploy |
| `--platform <plat>` | string[] | [] | Platform constraints |

**Output**:
```
✅ Script 'backup-db' added to configuration

Source: ./scripts/backup-db.sh
Target: ~/bin/backup-db
Platforms: macos, linux

Next steps:
  1. Ensure script exists: ls scripts/backup-db.sh
  2. Commit and push changes
  3. Run dotfiles sync to deploy
```

#### 5.2 dotfiles script remove

Similar to tool remove

#### 5.3 dotfiles script list

**Output**:
```
📜 Managed Scripts (2 total)

NAME         SOURCE                      TARGET              STATUS
backup-db    ./scripts/backup-db.sh      ~/bin/backup-db     ✓ Deployed
sync-notes   ./scripts/sync-notes.ps1    ~/bin/sync-notes    ✗ Not deployed
```

---

### 6. dotfiles status

**Purpose**: Display current configuration and sync status  
**Priority**: P2

**Usage**:
```bash
dotfiles status [options]
```

**Output**:
```
📊 Dotfiles CLI Status

Machine: macbook-pro.local
Platform: macOS 14.1
Repository: /Users/user/.dotfiles
Config: config.yaml (version 1.0)
Last Sync: 2025-10-19 10:30:00 (2 hours ago)

📦 Tools: 5 total
  ✓ 4 installed
  ⚠ 1 platform incompatible
  
⚙️  Dotfiles: 10 total
  ✓ 10 linked
  
📜 Scripts: 2 total
  ✓ 2 deployed

Repository Status:
  ✓ Clean (no uncommitted changes)
  ✓ Up to date with origin/main
```

---

### 7. dotfiles config

**Purpose**: Manage configuration file  
**Priority**: P2

**Subcommands**:

#### 7.1 dotfiles config validate

**Usage**:
```bash
dotfiles config validate [file]
```

**Arguments**:
| Argument | Required | Description |
|----------|----------|-------------|
| `file` | No | Config file path (default: ./config.yaml) |

**Output** (Valid):
```
✅ Configuration valid

File: /Users/user/.dotfiles/config.yaml
Version: 1.0
Tools: 5
Dotfiles: 10
Scripts: 2
```

**Output** (Invalid):
```
❌ Configuration invalid

Errors:
  1. Line 10: tools[0].install.macos is required
  2. Line 25: tools[3].version must be semver or 'latest'
  3. Line 40: scripts[0].source file not found
```

#### 7.2 dotfiles config edit

**Usage**:
```bash
dotfiles config edit
```

Opens config.yaml in default editor (respects $EDITOR env var)

---

## Output Format Standards

### Human-Readable Output

**Guidelines**:
- Use emoji/unicode symbols for visual clarity (✓, ✗, ⚠, 🔄, etc.)
- Color coding via chalk:
  - Green: Success
  - Red: Errors
  - Yellow: Warnings
  - Blue: Info
  - Cyan: Prompts
- Show progress indicators for operations > 2 seconds
- Group related output (tools, dotfiles, scripts)
- Always show "Next steps" after state-changing operations

### JSON Output (--json flag)

**Structure**:
```typescript
interface CommandOutput {
  success: boolean;
  timestamp: string; // ISO 8601
  command: string;
  data: Record<string, any>; // Command-specific data
  errors?: Array<{
    code: string;
    message: string;
    details?: any;
  }>;
  warnings?: string[];
  duration_ms?: number;
}
```

**Example**:
```json
{
  "success": true,
  "timestamp": "2025-10-19T10:30:00Z",
  "command": "sync",
  "data": {
    "tools": { "installed": 4, "skipped": 1 },
    "dotfiles": { "linked": 10 },
    "scripts": { "deployed": 2 }
  },
  "duration_ms": 92000
}
```

---

## Error Handling Standards

### Error Message Format

```
❌ <Operation> failed: <High-level reason>

Details: <Specific error message>

Suggestion: <Remediation steps>

For more help, run: dotfiles <command> --help
```

**Example**:
```
❌ Tool installation failed: docker

Details: Command exited with code 1
  brew install docker
  Error: Permission denied

Suggestion: Run with elevated permissions or check system requirements
  https://docs.docker.com/install

For more help, run: dotfiles tool --help
```

### Validation Errors

```
❌ Configuration validation failed

File: /Users/user/.dotfiles/config.yaml

Errors:
  1. Line 10, tools[0].install.macos
     Required field missing
     
  2. Line 25, tools[3].version
     Must be semver format (x.y.z) or 'latest'
     Got: "1.2"
     
  3. Line 40, scripts[0].source
     File not found: ./scripts/missing.sh

Fix these errors and run: dotfiles config validate
```

---

## Testing Contracts

### Unit Test Requirements

Each command must have tests covering:
1. Valid input with expected output
2. Invalid input with appropriate error
3. Edge cases (empty config, missing files, etc.)
4. --dry-run mode behavior
5. --json output format
6. Error exit codes

### Integration Test Requirements

Critical workflows requiring integration tests:
1. Bootstrap → Sync workflow (User Story 1)
2. Tool add → Sync → Verify installation (User Story 2)
3. Dotfile link → Conflict resolution (User Story 3)
4. Interrupted sync → Resume (FR-013)
5. Cross-platform sync (macOS → Linux)

---

**CLI Contracts Complete**: All commands defined with inputs, outputs, errors, and acceptance criteria.

