# pendulo — Product Spec (v1)

## The Problem

Developers work across multiple machines. Each one accumulates shell aliases, dotfiles, and tool configurations over time — but these changes rarely make it to other machines. Setting up a new machine means reconstructing months of muscle-memory configuration from scratch, and keeping machines in sync is a manual, error-prone process with no clear workflow.

## What pendulo Is

`pendulo` is a command-line tool that treats your development environment as a versioned, portable artifact. You keep your shell configs and dotfiles in a git repository. `pendulo` clones that repository onto any machine, symlinks the files into the locations where your shell and tools expect them, and keeps everything in sync with the remote as you make changes.

The name reflects the core mechanic: your environment swings between machines and stays in sync, like a pendulum.

## User Flow

### First time on a new machine

A developer gets a new machine. They install `pendulo` with a single command pasted from the project README:

```
curl -fsSL https://raw.githubusercontent.com/riley-rangel/.dotfiles/main/install.sh | sh
```

This installs the tool and loads it into the current shell session. No other setup is required.

### Applying a configuration

The developer runs:

```
pendulo sync <config-repo-url>
```

`pendulo` clones the repository at that URL, reads a config file inside it, and symlinks the declared dotfiles and shell configs into the expected locations on the local machine. The shell is now configured exactly as it is on their other machines.

### Keeping in sync

As the developer works, they may update a config file directly in the cloned repository, or edit a symlinked file in place. When they're ready to share those changes:

```
pendulo sync
```

This pulls any changes from the remote and pushes local changes up. If there's a conflict, `pendulo` surfaces it and asks the developer to resolve it before proceeding.

To only receive changes from the remote:

```
pendulo sync --down
```

To only send local changes to the remote:

```
pendulo sync --up
```

To see what would happen before committing to a sync:

```
pendulo sync --status
```

This shows whether local files are ahead of, behind, or in sync with the remote.

### Checking tool state

```
pendulo status
```

Shows the currently configured config repository URL and a summary of the active configuration — what's symlinked, where, and whether the local state is clean.

### Keeping the tool up to date

```
pendulo update
```

Updates `pendulo` itself to the latest release.

## What v1 Covers

- Installing `pendulo` via a one-line curl script
- Syncing a remote git repository as the source of truth for configuration
- Symlinking **shell configs** (e.g. `.zshrc`, `.bashrc`, `.bash_profile`) into their expected home directory locations
- Symlinking **dotfiles** (e.g. `.gitconfig`, `.vimrc`, `.tmux.conf`) into their expected locations
- The full `sync` command surface: bidirectional, `--down`, `--up`, `--status`
- `pendulo status` for inspecting current configuration
- `pendulo update` for self-updating the tool

## What v1 Does Not Cover

- Package manager or application installation
- Arbitrary setup script execution
- Machine-specific configuration overrides
- GUI or app-level preferences
- Secret or credential management
