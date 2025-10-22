# Future Enhancements: Dotfiles CLI

**Purpose**: Track post-MVP improvements and feature requests  
**Status**: Backlog for future releases  
**Last Updated**: October 19, 2025

---

## Validation & Error Prevention

### FE-001: File Existence Validation in Config Lint

**Priority**: P2 (High - Prevents deployment errors)  
**Complexity**: Low  
**Requested**: 2025-10-19

**Description**:
Enhance `dotfiles config validate` command to verify that script source paths and dotfile paths actually exist in the repository.

**Current Behavior**:
- Schema validation checks that paths are strings and not empty
- No verification that files actually exist at those paths
- Errors discovered only when sync runs and tries to copy missing files

**Desired Behavior**:
```bash
dotfiles config validate

# Output:
✅ Configuration valid

File: /Users/yourname/.dotfiles/config.yaml
Version: 1.0
Tools: 5 ✓
Dotfiles: 10 ✓
Scripts: 2 ⚠

Warnings:
  ⚠ scripts[0].source: File not found at ./scripts/backup-db.sh
  ⚠ dotfiles.files[3]: File not found at dotfiles/.config/nvim/init.vim

Fix these paths or create the missing files.
```

**Implementation Notes**:
```typescript
// src/core/config.ts - Enhanced validation
export function validateConfig(manifest: ConfigManifest, repoRoot: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  
  // Schema validation (existing)
  const schemaResult = ConfigManifestSchema.safeParse(manifest);
  if (!schemaResult.success) {
    // ... handle schema errors
  }
  
  // File existence validation (NEW)
  for (const script of manifest.scripts) {
    const scriptPath = path.join(repoRoot, script.source);
    if (!fs.existsSync(scriptPath)) {
      warnings.push({
        type: 'missing_file',
        path: `scripts[${index}].source`,
        message: `File not found at ${script.source}`,
        suggestion: `Create file or update path in config.yaml`,
      });
    }
  }
  
  // Dotfile existence validation (NEW)
  const dotfilesDir = path.join(repoRoot, manifest.dotfiles.source_dir);
  for (const dotfile of manifest.dotfiles.files) {
    const dotfilePath = path.join(dotfilesDir, dotfile);
    if (!fs.existsSync(dotfilePath)) {
      warnings.push({
        type: 'missing_file',
        path: `dotfiles.files[${index}]`,
        message: `File not found at ${dotfile}`,
        suggestion: `Create file in ${manifest.dotfiles.source_dir} or remove from config.yaml`,
      });
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
```

**Benefits**:
- Catch configuration errors before deployment
- Better developer experience (fail fast with clear messages)
- Aligns with Constitution V (Error Recovery) - validate preconditions before operations

**Testing**:
- Unit test: Config with missing script source → Warning returned
- Unit test: Config with all files present → No warnings
- Integration test: `dotfiles config validate` detects missing files

**Related**:
- Could extend to validate tool installation commands (detect typos like `breq` instead of `brew`)
- Could validate version check commands actually output parseable versions

---

### FE-002: Smart Config Sync Detection

**Priority**: P3 (Nice to have)  
**Complexity**: Medium

**Description**:
Automatically detect when config.yaml has changed in repository and prompt user to re-sync.

**Current Behavior**:
- User must manually remember to run `dotfiles sync` after pulling config changes
- No notification that new tools/scripts are available

**Desired Behavior**:
```bash
# After git pull that updated config.yaml
dotfiles status

# Output:
📊 Dotfiles CLI Status

⚠️  Configuration has changed since last sync
  New tools: vim, docker
  Removed tools: none
  
Run 'dotfiles sync' to apply changes
```

**Implementation**:
- Store hash of config.yaml in machine state
- Compare current hash with stored hash
- Display diff of changes (new/removed/updated items)

---

## User Experience Improvements

### FE-003: Interactive Config Editor

**Priority**: P3 (Nice to have)  
**Complexity**: Medium

**Description**:
Provide TUI (Text User Interface) for editing config.yaml without manual YAML editing.

**Example**:
```bash
dotfiles config edit --interactive

# Opens inquirer-based editor:
┌─ Dotfiles Configuration Editor ─────────────────┐
│                                                  │
│  Tools (5):                                      │
│  › node@18.16.0                                  │
│    vim (latest)                                  │
│    docker (latest)                               │
│                                                  │
│  [A]dd Tool  [E]dit  [D]elete  [Q]uit           │
└──────────────────────────────────────────────────┘
```

**Benefits**:
- Lower barrier to entry for YAML-averse users
- Guided input prevents syntax errors
- Maintains human-readable YAML for git tracking

---

### FE-004: Config Templates / Presets

**Priority**: P3 (Nice to have)  
**Complexity**: Low

**Description**:
Provide pre-built configuration templates for common development stacks.

**Example**:
```bash
dotfiles init --template web-development

# Generates config.yaml with:
# - Node.js
# - Git
# - VS Code
# - Common dotfiles (.bashrc, .gitconfig)
```

**Templates**:
- `web-development`: Node, npm, git, VS Code
- `python-development`: Python, pip, pyenv, virtualenv
- `devops`: Docker, kubectl, terraform, AWS CLI
- `minimal`: Basic shell, git, editor

---

## Performance & Scale

### FE-005: Parallel Tool Installation

**Priority**: P2 (High - Performance improvement)  
**Complexity**: Medium

**Description**:
Install multiple tools concurrently instead of sequentially.

**Current Design** (from research.md):
- Sequential installation: one tool at a time
- Long bootstrap times if many tools

**Enhancement**:
- Install tools in parallel (default: 5 concurrent)
- Configurable concurrency: `dotfiles sync --jobs 10`
- Respect dependencies if added in future

**Performance Impact**:
- Current: 10 tools × 30 sec each = 5 minutes
- Parallel (5 jobs): 10 tools / 5 × 30 sec = 1 minute

---

### FE-006: Incremental Sync Optimization

**Priority**: P2 (High - Performance improvement)  
**Complexity**: Low

**Description**:
Skip unchanged items during sync for faster operations.

**Current Design**:
- Check every tool's version on every sync
- Re-link all dotfiles even if unchanged

**Enhancement**:
- Track checksums/timestamps of config items
- Only process changed items
- `dotfiles sync --force` to override and sync all

---

## Advanced Features

### FE-007: Dependency Resolution

**Priority**: P4 (Future)  
**Complexity**: High

**Description**:
Support tool dependencies (e.g., "kubectl requires docker").

**Example Config**:
```yaml
tools:
  - name: kubectl
    depends_on: [docker]
    install:
      macos: "brew install kubectl"
```

**Benefits**:
- Automatic installation ordering
- Prevent errors from missing dependencies
- Better user experience for complex stacks

**Challenges**:
- Circular dependency detection
- Cross-platform dependency mapping
- Increased config complexity

---

### FE-008: Plugin System

**Priority**: P4 (Future)  
**Complexity**: High

**Description**:
Allow custom dependency types beyond tool/dotfile/script.

**Example**:
```yaml
plugins:
  - vscode-extensions
  - homebrew-taps
  
vscode_extensions:
  - ms-python.python
  - esbenp.prettier-vscode
```

**Note**: This would justify the unified dependencies schema (see research.md Section 8). Currently rejected due to YAGNI, but plugin system would be the forcing function.

---

### FE-009: Multi-Environment Support

**Priority**: P3 (Nice to have)  
**Complexity**: Medium

**Description**:
Support different configurations for work/personal/etc.

**Example**:
```yaml
environments:
  personal:
    tools: [node, vim]
  work:
    tools: [node, vim, docker, aws-cli]
```

**Usage**:
```bash
dotfiles sync --env work
```

---

## Developer Experience

### FE-010: Shell Completion

**Priority**: P2 (High - UX improvement)  
**Complexity**: Low

**Description**:
Generate shell completion scripts for bash/zsh/fish.

**Example**:
```bash
# Enable completion
dotfiles completion bash > /usr/local/etc/bash_completion.d/dotfiles

# Then:
dotfiles sy<TAB>  # Completes to: dotfiles sync
dotfiles tool add no<TAB>  # Completes to: dotfiles tool add node
```

**Implementation**:
- Commander.js supports completion generation
- Package completion scripts with CLI
- Document in quickstart.md

---

### FE-011: Git Hooks Integration

**Priority**: P3 (Nice to have)  
**Complexity**: Low

**Description**:
Automatically validate config on pre-commit.

**Example**:
```bash
# .git/hooks/pre-commit
#!/bin/bash
dotfiles config validate || exit 1
```

**Benefits**:
- Prevent committing invalid configs
- Catch errors before they reach remote
- Team collaboration improvement

---

## Security & Privacy

### FE-012: Secret Management Integration

**Priority**: P2 (High - Security improvement)  
**Complexity**: Medium

**Description**:
Integrate with secret managers to prevent committing sensitive data.

**Current**:
- Warning in edge cases about sensitive data in dotfiles
- No active prevention

**Enhancement**:
- Detect potential secrets in dotfiles (API keys, passwords)
- Integrate with 1Password, pass, or similar
- Template syntax: `{{ secret "api_key" }}`

**Example**:
```bash
# .bashrc
export API_KEY="{{ secret 'work/api_key' }}"
```

On sync, CLI fetches secret from manager and interpolates.

---

## Documentation & Onboarding

### FE-013: Interactive Tutorial

**Priority**: P3 (Nice to have)  
**Complexity**: Medium

**Description**:
Guided walkthrough for first-time users.

**Example**:
```bash
dotfiles tutorial

# Interactive prompts:
# 1. Create first tool entry
# 2. Add dotfile
# 3. Run sync
# 4. See changes
```

---

### FE-014: Migration Tool from Other Dotfile Managers

**Priority**: P3 (Nice to have)  
**Complexity**: Medium

**Description**:
Import configurations from other dotfile managers (yadm, chezmoi, homesick).

**Example**:
```bash
dotfiles import --from yadm
# Converts yadm config to dotfiles CLI config.yaml
```

---

### FE-015: Proactive Git Authentication Detection

**Priority**: P3 (Nice to have)  
**Complexity**: Low

**Description**:
Detect git authentication issues before attempting operations and guide users through setup.

**Current Behavior**:
- Bootstrap/sync operations fail with git error messages
- User must troubleshoot git authentication manually
- Error messages from git can be cryptic

**Desired Behavior**:
```bash
# Bootstrap script checks authentication first
dotfiles bootstrap https://github.com/user/dotfiles

🔍 Checking git authentication...
⚠️  Git authentication not configured for GitHub

Would you like to set up authentication now? (y/n): y

Choose authentication method:
  1. HTTPS with credential caching (recommended)
  2. SSH key
  
Your choice: 1

✓ Configuring HTTPS credential caching...
  git config --global credential.helper cache

You'll be prompted for GitHub credentials on first clone.
Proceeding with bootstrap...
```

**Implementation**:
```bash
# Check git authentication
check_git_auth() {
  local repo_url="$1"
  
  # Extract host from URL
  if [[ "$repo_url" =~ github.com ]]; then
    # Test authentication
    if [[ "$repo_url" =~ ^git@ ]]; then
      # SSH URL
      if ! ssh -T git@github.com 2>&1 | grep -q "successfully authenticated"; then
        return 1  # SSH not configured
      fi
    else
      # HTTPS URL - check credential helper
      if ! git config --get credential.helper &>/dev/null; then
        return 2  # Credentials not cached
      fi
    fi
  fi
  
  return 0  # Authentication OK
}

# In bootstrap script
if ! check_git_auth "$REPO_URL"; then
  offer_auth_setup
fi
```

**Benefits**:
- Better user experience for first-time setup
- Reduces support burden
- Guides users to simplest authentication method
- Catches issues before clone fails

**Related**:
- Could extend to other git hosts (GitLab, Bitbucket)
- Could offer to create SSH key if missing
- Could integrate with GitHub CLI for easier auth

---

## Prioritization Matrix

| Priority | Enhancement | Impact | Complexity | Release |
|----------|------------|--------|------------|---------|
| P2 | FE-001: File validation | High | Low | v1.1 |
| P2 | FE-005: Parallel install | High | Medium | v1.2 |
| P2 | FE-006: Incremental sync | High | Low | v1.1 |
| P2 | FE-010: Shell completion | Medium | Low | v1.1 |
| P2 | FE-012: Secret management | High | Medium | v1.2 |
| P3 | FE-002: Sync detection | Medium | Medium | v1.3 |
| P3 | FE-003: Interactive editor | Medium | Medium | v1.3 |
| P3 | FE-004: Config templates | Low | Low | v1.2 |
| P3 | FE-009: Multi-environment | Medium | Medium | v2.0 |
| P3 | FE-011: Git hooks | Low | Low | v1.2 |
| P3 | FE-013: Tutorial | Medium | Medium | v1.3 |
| P3 | FE-014: Migration tool | Medium | Medium | v1.3 |
| P3 | FE-015: Git auth detection | Medium | Low | v1.2 |
| P4 | FE-007: Dependencies | High | High | v2.0 |
| P4 | FE-008: Plugin system | High | High | v2.0+ |

---

## Contributing

To propose a new enhancement:
1. Create issue with `[Enhancement]` prefix
2. Use this template:
   - **Description**: What and why
   - **Current vs Desired**: Behavior comparison
   - **Priority**: User impact assessment
   - **Complexity**: Implementation estimate
3. Label appropriately: `enhancement`, `good-first-issue`, `help-wanted`

---

**Version**: 1.0  
**Next Review**: After v1.0 release

