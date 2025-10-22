# Quickstart Guide: Dotfiles CLI

**Purpose**: Get started with dotfiles CLI in under 15 minutes  
**Date**: October 19, 2025  
**Audience**: Developers setting up development environment synchronization

## Overview

The Dotfiles CLI helps you maintain a consistent development environment across multiple machines. Manage dotfiles, tools, and scripts in a git repository and sync them effortlessly.

**What you'll accomplish**:
1. Bootstrap the CLI on your first machine
2. Configure tools and dotfiles
3. Sync to a second machine

**Time estimate**: 10-15 minutes

---

## Prerequisites

Before starting, ensure you have:

- **Git** installed (`git --version`)
- **Node.js 18+** installed (`node --version`)
- **A GitHub account** (or GitLab/Bitbucket)
- **Git authentication configured** (SSH key or HTTPS credentials)
- **GNU Stow** (macOS: `brew install stow`, Linux: `sudo apt install stow`)

### Setting Up Git Authentication

**Option 1: HTTPS with Credential Caching (Recommended for Beginners)**

```bash
# Configure git to cache credentials
git config --global credential.helper cache

# Set cache timeout to 1 hour (default is 15 minutes)
git config --global credential.helper 'cache --timeout=3600'

# First time you clone, enter username/password
# Credentials will be cached for subsequent operations
```

**Option 2: SSH Key (Recommended for Advanced Users)**

```bash
# Generate SSH key
ssh-keygen -t ed25519 -C "your_email@example.com"

# Start ssh-agent
eval "$(ssh-agent -s)"

# Add key to ssh-agent
ssh-add ~/.ssh/id_ed25519

# Copy public key to clipboard
# macOS:
pbcopy < ~/.ssh/id_ed25519.pub

# Linux:
cat ~/.ssh/id_ed25519.pub | xclip -selection clipboard

# Add to GitHub: Settings > SSH and GPG Keys > New SSH Key
# Paste the public key
```

**Verify Authentication**:
```bash
# Test SSH connection to GitHub
ssh -T git@github.com
# Expected: "Hi username! You've successfully authenticated..."

# Or test HTTPS (will prompt for credentials if not cached)
git ls-remote https://github.com/username/dotfiles.git
```

---

## Step 1: Bootstrap on Your Primary Machine

### 1.1 Create a Dotfiles Repository

```bash
# Create a new directory for your dotfiles
mkdir -p ~/.dotfiles
cd ~/.dotfiles

# Initialize git repository
git init
git branch -M main

# Create GitHub repository (using GitHub CLI)
gh repo create dotfiles --private --source=. --remote=origin

# Or manually create on GitHub and add remote:
# git remote add origin https://github.com/yourusername/dotfiles.git
```

### 1.2 The CLI Lives in Your Dotfiles Repo

**Important**: Unlike other CLI tools, the dotfiles CLI **lives inside your repository**. This ensures:
- ✅ Config and CLI versions are always in sync
- ✅ Updates via `git pull` (no separate npm install needed)
- ✅ Team members get exact same CLI behavior
- ✅ No global npm package pollution

**You'll install it in the next step** when you initialize your dotfiles repo.

### 1.3 Set Up the CLI in Your Repo

```bash
cd ~/.dotfiles

# Initialize package.json for the CLI
cat > package.json << 'EOF'
{
  "name": "my-dotfiles",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "test": "vitest"
  },
  "dependencies": {
    "commander": "^11.0.0",
    "js-yaml": "^4.1.0",
    "chalk": "^5.3.0",
    "inquirer": "^9.2.0",
    "execa": "^8.0.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@types/node": "^18.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.3.0",
    "vitest": "^1.0.0",
    "@biomejs/biome": "^1.4.0"
  }
}
EOF

# Install CLI dependencies
npm install

# Create CLI source directory structure
mkdir -p src/{commands,core,models,utils,schemas}

# Create wrapper script
cat > dotfiles << 'EOF'
#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "$0" || echo "$0")")" && pwd)"
cd "$SCRIPT_DIR"
npx --yes tsx src/index.ts "$@"
EOF

# Make executable
chmod +x dotfiles

# Add to PATH
mkdir -p ~/bin
ln -sf ~/.dotfiles/dotfiles ~/bin/dotfiles

# Create initial config.yaml
cat > config.yaml << 'EOF'
version: "1.0"

metadata:
  description: "My development environment"
  last_updated: "2025-10-19T10:00:00Z"

tools: []

dotfiles:
  source_dir: "./dotfiles"
  files: []

scripts: []
EOF

# Create dotfiles directory (for STOW)
mkdir -p dotfiles

# Test CLI (after implementing in src/)
dotfiles --version  # Will work once src/index.ts is implemented
```

**Note**: The CLI source code will be implemented in later steps. For now, this sets up the structure.

---

## Step 2: Add Your First Tool

Let's add Node.js to your managed tools.

```bash
# Add Node.js with interactive prompts
dotfiles tool add node

# Or non-interactive:
dotfiles tool add node \
  --install "brew install node@18" \
  --version "18.16.0" \
  --version-check "node --version" \
  --platform macos
```

**Interactive prompt example**:
```
Tool name: node

Platform support: 
  [x] macOS
  [ ] Linux  
  [ ] Windows

Installation command (macOS): brew install node@18
Version check command [node --version]: 
Desired version [latest]: 18.16.0

✓ Tool configuration:
  Name: node
  Platforms: macos
  Version: 18.16.0
  
Add this tool? (y/n): y

✅ Tool 'node' added to configuration
```

Your `config.yaml` now contains:
```yaml
tools:
  - name: node
    platforms: [macos]
    install:
      macos: "brew install node@18"
    version_check: "node --version"
    version: "18.16.0"
```

---

## Step 3: Add Dotfiles

### 3.1 Move Existing Dotfiles to Repository

```bash
cd ~/.dotfiles

# Copy your existing dotfiles to the repository
cp ~/.bashrc dotfiles/.bashrc
cp ~/.vimrc dotfiles/.vimrc
cp ~/.gitconfig dotfiles/.gitconfig

# Update config.yaml to track these files
dotfiles config edit
```

Add to the `dotfiles.files` array:
```yaml
dotfiles:
  source_dir: "./dotfiles"
  files:
    - .bashrc
    - .vimrc
    - .gitconfig
```

### 3.2 Link Dotfiles

```bash
# Remove originals (STOW will create symlinks)
rm ~/.bashrc ~/.vimrc ~/.gitconfig

# Link dotfiles using STOW
dotfiles dotfile link .bashrc
dotfiles dotfile link .vimrc
dotfiles dotfile link .gitconfig

# Or link all at once with sync
dotfiles sync --dotfiles-only
```

Expected output:
```
🔗 Linking dotfiles...

✓ .bashrc - Symlink created
✓ .vimrc - Symlink created  
✓ .gitconfig - Symlink created

✅ 3 dotfiles linked successfully
```

Verify symlinks:
```bash
ls -la ~/ | grep -E '\.(bashrc|vimrc|gitconfig)'
```

You should see:
```
.bashrc -> /Users/yourname/.dotfiles/dotfiles/.bashrc
.vimrc -> /Users/yourname/.dotfiles/dotfiles/.vimrc
.gitconfig -> /Users/yourname/.dotfiles/dotfiles/.gitconfig
```

---

## Step 4: Commit and Push

```bash
cd ~/.dotfiles

# Stage all changes
git add .

# Commit
git commit -m "Initial dotfiles configuration"

# Push to GitHub
git push -u origin main
```

---

## Step 5: Sync to a Second Machine

Now let's sync your configuration to another machine.

### 5.1 Bootstrap on Second Machine

**Option A: macOS/Linux**
```bash
# Run bootstrap script from GitHub
curl -fsSL https://raw.githubusercontent.com/yourusername/dotfiles/main/scripts/bootstrap-unix.sh | bash -s -- https://github.com/yourusername/dotfiles
```

**Option B: Windows (PowerShell)**
```powershell
# Run bootstrap script from GitHub
iwr -useb https://raw.githubusercontent.com/yourusername/dotfiles/main/scripts/bootstrap-windows.ps1 | iex -RepoUrl "https://github.com/yourusername/dotfiles"
```

**Option C: Manual**
```bash
# Clone repository
git clone https://github.com/yourusername/dotfiles ~/.dotfiles
cd ~/.dotfiles

# Install CLI
npm install -g .

# Run initial sync
dotfiles sync
```

### 5.2 Review Sync Results

```bash
dotfiles status
```

Expected output:
```
📊 Dotfiles CLI Status

Machine: laptop.local
Platform: macOS 14.1
Repository: /Users/yourname/.dotfiles
Last Sync: 2025-10-19 11:00:00 (just now)

📦 Tools: 1 total
  ✓ 1 installed (node@18.16.0)
  
⚙️  Dotfiles: 3 total
  ✓ 3 linked
  
📜 Scripts: 0 total

Repository Status:
  ✓ Clean
  ✓ Up to date with origin/main
```

---

## Step 6: Add Cross-Platform Tool

Let's add a tool with platform-specific install commands.

```bash
# Edit config.yaml
dotfiles config edit
```

Add a cross-platform tool:
```yaml
tools:
  - name: node
    # ... (existing)
  
  - name: vim
    platforms: [macos, linux, windows]
    install:
      macos: "brew install vim"
      linux: "sudo apt-get install vim"
      windows: "choco install vim"
    version_check: "vim --version | head -n1"
    version: latest
```

Commit and push:
```bash
git add config.yaml
git commit -m "Add vim tool"
git push
```

Sync on other machines:
```bash
# On macOS machine
dotfiles sync  # Runs: brew install vim

# On Linux machine
dotfiles sync  # Runs: sudo apt-get install vim
```

---

## Step 7: Add Custom Scripts

### 7.1 Create a Script

```bash
cd ~/.dotfiles

# Create scripts directory
mkdir -p scripts

# Create a backup script
cat > scripts/backup-db.sh << 'EOF'
#!/usr/bin/env bash
set -euo pipefail

# Database backup script
BACKUP_DIR="$HOME/backups/db"
mkdir -p "$BACKUP_DIR"

echo "Backing up database..."
pg_dump myapp > "$BACKUP_DIR/backup-$(date +%Y%m%d-%H%M%S).sql"
echo "✓ Backup complete"
EOF

chmod +x scripts/backup-db.sh
```

### 7.2 Register Script

```bash
dotfiles script add backup-db \
  --source "./scripts/backup-db.sh" \
  --target "~/bin/backup-db" \
  --executable \
  --platform macos linux
```

Your `config.yaml` now includes:
```yaml
scripts:
  - name: backup-db
    source: "./scripts/backup-db.sh"
    target: "~/bin/backup-db"
    executable: true
    platforms: [macos, linux]
```

### 7.3 Deploy Script

```bash
# Commit and push
git add scripts/ config.yaml
git commit -m "Add backup-db script"
git push

# Sync to deploy script
dotfiles sync --scripts-only
```

The script is now available at `~/bin/backup-db` on all machines.

---

## Common Workflows

### Daily Workflow: Updating Dotfiles

```bash
# 1. Edit dotfiles in your IDE (changes reflected via symlinks)
vim ~/.bashrc  # Actually editing ~/.dotfiles/dotfiles/.bashrc

# 2. Test changes
source ~/.bashrc

# 3. Commit and push
cd ~/.dotfiles
git add dotfiles/.bashrc
git commit -m "Update bashrc with new aliases"
git push

# 4. Sync on other machines
# (On other machine)
cd ~/.dotfiles
git pull
# Changes automatically reflected via symlinks!
```

### Adding a New Machine

```bash
# On new machine, run bootstrap
curl -fsSL https://raw.githubusercontent.com/yourusername/dotfiles/main/scripts/bootstrap-unix.sh | bash -s -- https://github.com/yourusername/dotfiles

# That's it! Everything syncs automatically.
```

### Checking What Will Change (Dry Run)

```bash
# Preview changes before applying
dotfiles sync --dry-run
```

Expected output:
```
🔄 Syncing Development Environment (DRY RUN)

📦 Tools (changes)
  Would install: vim (latest)
  
⚙️  Dotfiles (no changes)
  
📜 Scripts (no changes)

No changes will be applied. Run without --dry-run to sync.
```

### Handling Conflicts

```bash
# If you have existing dotfiles when linking
dotfiles dotfile link .gitconfig
```

Prompt:
```
⚠ File already exists: /Users/yourname/.gitconfig

Options:
  [B]ackup and replace (moves existing to .gitconfig.bak)
  [M]erge (manual merge required)
  [S]kip (don't link)
  
Your choice: B

✓ Existing file backed up to .gitconfig.bak
✓ Symlink created successfully
```

---

## Tips & Best Practices

### 1. Use Dry Run Before Big Changes
```bash
# Always check what will change first
dotfiles sync --dry-run
```

### 2. Version Control Everything
```bash
# Commit frequently
cd ~/.dotfiles
git add .
git commit -m "Descriptive message"
git push
```

### 3. Document Platform-Specific Tools
```yaml
# Add descriptions for clarity
tools:
  - name: docker
    platforms: [linux]
    install:
      linux: "curl -fsSL https://get.docker.com | sh"
    version: latest
    description: "Container runtime (Linux only - use Docker Desktop on macOS)"
```

### 4. Use Latest for Frequently Updated Tools
```yaml
# For tools that update often
tools:
  - name: kubectl
    install:
      macos: "brew install kubectl"
      linux: "snap install kubectl --classic"
    version: latest  # Always install latest version
```

### 5. Organize Dotfiles by Category
```
dotfiles/
├── .bashrc           # Shell configuration
├── .vimrc           # Editor configuration
├── .gitconfig       # Git configuration
├── .config/         # App configurations
│   ├── nvim/
│   └── tmux/
└── .ssh/            # SSH configs (careful with secrets!)
    └── config
```

### 6. Check Status Regularly
```bash
# Quick health check
dotfiles status

# List all tools and their status
dotfiles tool list --status
```

---

## Troubleshooting

### Issue: STOW command not found

**Solution**:
```bash
# macOS
brew install stow

# Ubuntu/Debian
sudo apt-get install stow

# Fedora
sudo dnf install stow
```

### Issue: Permission denied when installing tools

**Solution**: Some tools require sudo. Make sure your install commands include sudo where needed:
```yaml
install:
  linux: "sudo apt-get install vim"  # ✓ Correct
  linux: "apt-get install vim"       # ✗ Will fail without sudo
```

### Issue: Symlink conflict

**Solution**: Use the backup option or manually remove the existing file:
```bash
# Option 1: Backup via CLI prompt
dotfiles dotfile link .bashrc
# Choose [B]ackup option

# Option 2: Manual backup
mv ~/.bashrc ~/.bashrc.bak
dotfiles dotfile link .bashrc
```

### Issue: Tool installed but version check fails

**Solution**: Verify the version check command outputs parseable version:
```bash
# Test your version check command
node --version
# Output: v18.16.0

# If output isn't a version number, adjust the command
vim --version | head -n1
# Output: VIM - Vi IMproved 9.0 (2022 Jun 28)
```

### Issue: Sync interrupted, state inconsistent

**Solution**: Resume the sync operation:
```bash
# Sync automatically detects interrupted state and resumes
dotfiles sync --resume
```

### Issue: Git authentication failed during bootstrap

**Error**:
```
Error: Failed to clone repository
fatal: could not read Username for 'https://github.com': terminal prompts disabled
```

**Solution**:

**For HTTPS repositories**:
```bash
# Set up credential caching
git config --global credential.helper cache

# Try bootstrap again - you'll be prompted for username/password
curl -fsSL https://raw.githubusercontent.com/user/dotfiles/main/scripts/bootstrap-unix.sh | bash -s -- https://github.com/user/dotfiles
```

**For SSH repositories** (git@github.com):
```bash
# Verify SSH key is set up
ssh -T git@github.com

# If not authenticated, set up SSH key:
ssh-keygen -t ed25519 -C "your_email@example.com"
ssh-add ~/.ssh/id_ed25519

# Add public key to GitHub
cat ~/.ssh/id_ed25519.pub
# Copy output and add to: GitHub Settings > SSH and GPG Keys

# Try bootstrap again
curl -fsSL https://raw.githubusercontent.com/user/dotfiles/main/scripts/bootstrap-unix.sh | bash -s -- git@github.com:user/dotfiles.git
```

**Switching from SSH to HTTPS** (easier for beginners):
```bash
# If you have SSH URL in your repo, switch to HTTPS
cd ~/.dotfiles
git remote set-url origin https://github.com/user/dotfiles.git

# Set up credential caching
git config --global credential.helper cache

# Pull will now prompt for username/password once
git pull
```

---

## Next Steps

Now that you're set up, explore advanced features:

1. **Add more tools**: `dotfiles tool add <name>`
2. **Manage scripts**: `dotfiles script add <name>`
3. **Automate syncs**: Set up cron job or systemd timer
4. **Share configs**: Invite team members to fork your dotfiles repo
5. **Advanced STOW**: Read about STOW options for complex directory structures

---

## Additional Resources

- **Full CLI Documentation**: `dotfiles --help`
- **Configuration Reference**: [contracts/yaml-schema.ts](./contracts/yaml-schema.ts)
- **Examples**: Browse community dotfiles repositories on GitHub
- **STOW Documentation**: https://www.gnu.org/software/stow/manual/stow.html

---

## Summary

You've learned to:
- ✅ Bootstrap dotfiles CLI on a machine
- ✅ Configure tools with platform-specific commands
- ✅ Manage dotfiles with symlinks via STOW
- ✅ Deploy custom scripts
- ✅ Sync configurations across machines
- ✅ Handle conflicts and edge cases

**Time taken**: ~15 minutes ⏱️

Your development environment is now version-controlled, synchronized, and maintainable! 🎉

