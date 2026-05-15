# Architecture

## Source Layout

`pendulo` lives under `pendulo/` in this repository until it is extracted to its own repo.

```
pendulo/
  main.go
  internal/
    config/    # parse pendulo.yaml from the cloned repo
    git/       # clone, pull, push, status via git subprocess
    symlink/   # create and verify symlinks
    state/     # read/write ~/.pendulo/state.json
install.sh
```

## Config File

A `pendulo.yaml` at the root of the user's dotfiles repo declares what gets symlinked and where. `src` is relative to the repo root; `dst` is the target path on the local machine.

```yaml
links:
  - src: shell/.zshrc
    dst: ~/.zshrc
  - src: git/.gitconfig
    dst: ~/.gitconfig
```

## Local State

Pendulo stores its own state at `~/.pendulo/`:

```
~/.pendulo/
  state.json   # config repo URL, path to cloned repo
  repo/        # the cloned dotfiles repo
```

## Modules

| Module | Responsibility |
|---|---|
| `config` | Parse and validate `pendulo.yaml` |
| `git` | Shell out to `git` for clone, pull, push, status |
| `symlink` | Create symlinks, verify they point to the right target |
| `state` | Read/write `state.json` |
| `main.go` | Command routing, wire modules together |

No third-party CLI framework — the command surface is simple enough for a direct `os.Args` switch.

## Install

`install.sh` detects OS and architecture, downloads the appropriate binary from GitHub releases, and places it in `~/.local/bin`. It prints a PATH reminder if that directory is not already on the user's PATH.

`pendulo update` runs the same download logic at runtime to self-update.
