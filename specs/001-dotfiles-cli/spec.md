# Feature Specification: Dotfiles CLI

**Feature Branch**: `001-dotfiles-cli`  
**Created**: October 19, 2025  
**Status**: Draft  
**Input**: User description: "Develop a CLI that can be used to make maintenance of development tools and configurations across machines painless. The idea here is that a developer continually iterates on his own development environment: adding tools, subtracting, defining scripts, updating scripts, etc. When working across multiple machines, or when migrating from one to another, it can be tedious to maintain .dotfiles, apps, scripts, and configurations so that they all stay up-to-date. I want to streamline this within a CLI that abstracts away the tedium. Ideally, this CLI would be used within a remote repository that the maintains their development environment setup. The developer can make changes to their .dotfiles or other configurations locally on their preferred IDE, or onboard/remove an application or tool that then want to be shared, then push up changes to the remote repo, and finally sync those changes to another machine. Additionally, if the CLI requires any initial bootstrapping on the machine to get the CLI to run, that should be available from a simple script available from a remote location that can be run once before running the CLI."

## Clarifications

### Session 2025-10-19

- Q: How should tool versions be managed in the repository configuration? → A: The CLI repository configuration must maintain the version of the tool when applicable. Not every piece will be versioned, but many tools are versioned. Configuration should support specifying a specific version or "latest" (e.g., npm packages with specific versions).
- Q: How should platform-specific tools be managed? → A: The CLI repository configuration must optionally maintain the supported platforms for a given tool. For example, if I use something on Mac, but something else on Linux, then I should be able to specify that, and the configuration will keep track of it for me.
- Q: How should dotfiles be managed on each machine? → A: Symlink from repository to home directory
- Q: What format should the configuration manifest use? → A: YAML - Human-readable, supports comments, git-friendly
- Q: How should the CLI determine the installation method for a tool? → A: Explicit in manifest (e.g., brew/apt/npm commands)
- Q: Where should the bootstrap script be accessible from? → A: GitHub raw URL in repository
- Q: How should the CLI detect the currently installed version of a tool? → A: Common version flags (--version, -v) per tool

## User Scenarios & Testing

### User Story 1 - Bootstrap Development Environment on New Machine (Priority: P1)

A developer receives a new laptop or needs to set up their development environment on a remote server. They want to quickly install all their tools, configurations, and dotfiles without manually remembering and installing each component.

**Why this priority**: This is the foundation of the entire system. Without the ability to bootstrap a new machine, none of the other features provide value. It's the critical first-use experience.

**Independent Test**: Can be fully tested by running a single bootstrap script on a fresh machine and verifying that the CLI is installed and ready to sync the development environment. Delivers immediate value by making the CLI available.

**Acceptance Scenarios**:

1. **Given** a fresh machine with no development environment setup, **When** the developer runs the bootstrap script from the repository's GitHub raw URL, **Then** the CLI is installed and ready to use
2. **Given** the CLI has been bootstrapped, **When** the developer runs the initial sync command, **Then** all dotfiles, configurations, and registered tools are installed on the machine
3. **Given** a machine with partial existing configurations, **When** the bootstrap process runs, **Then** existing configurations are preserved and the developer is prompted for conflict resolution

---

### User Story 2 - Add New Tool and Sync Across Machines (Priority: P2)

A developer discovers a useful new development tool on their primary workstation and wants to make it available on all their other machines. They install the tool, register it with the CLI, and push changes to their dotfiles repository so it can be installed on other machines.

**Why this priority**: This is the core value proposition - keeping development environments synchronized. It's the most common workflow after initial setup.

**Independent Test**: Can be tested by onboarding a new tool on one machine, pushing changes to the repository, and verifying that the tool can be installed on another machine through a sync command.

**Acceptance Scenarios**:

1. **Given** a developer has installed a new tool on their machine, **When** they run the onboard command with the tool name, **Then** the tool is registered in the repository configuration with installation command, version check command (e.g., --version), version information (specific version or "latest"), and optional platform constraints
2. **Given** a tool has been registered in the repository with a specific version, **When** the developer pushes changes and runs sync on another machine, **Then** the exact version of the tool is installed using the specified installation command
3. **Given** a tool is registered with version "latest", **When** sync runs, **Then** the most recent available version is installed using the specified installation command
4. **Given** a tool is already installed on a machine, **When** sync runs, **Then** the CLI checks the installed version using the configured version check command and skips installation if it matches, otherwise updates the tool

---

### User Story 3 - Update Dotfiles and Propagate Changes (Priority: P2)

A developer updates their shell configuration or other dotfiles in their preferred IDE. They want these changes to be available on all their machines without manually copying files.

**Why this priority**: Dotfile synchronization is a primary use case and directly addresses the pain point of maintaining consistent configurations across machines.

**Independent Test**: Can be tested by modifying a dotfile locally, pushing changes to the repository, and verifying that the changes appear on other machines after syncing.

**Acceptance Scenarios**:

1. **Given** dotfiles are managed in the repository, **When** the developer runs sync on a machine, **Then** symlinks are created from the home directory to the repository dotfiles
2. **Given** symlinks are established, **When** a developer modifies a dotfile in their IDE or directly in the home directory, **Then** the changes are immediately reflected in the repository (same file)
3. **Given** dotfile symlinks exist, **When** the developer commits and pushes changes, **Then** other machines can pull the repository updates and the symlinked files are automatically updated
4. **Given** a dotfile already exists in the home directory before sync, **When** sync attempts to create a symlink, **Then** the developer is prompted to backup and replace, merge, or skip the file

---

### User Story 4 - Remove Deprecated Tool Across Machines (Priority: P3)

A developer no longer needs a particular tool and wants to remove it from their development environment across all machines to keep things clean and reduce maintenance overhead.

**Why this priority**: While useful for maintenance, this is less critical than adding tools and syncing configurations. It's a quality-of-life improvement rather than core functionality.

**Independent Test**: Can be tested by removing a tool from the repository configuration, pushing changes, and verifying that sync operations on other machines can optionally uninstall the removed tool.

**Acceptance Scenarios**:

1. **Given** a tool is registered in the repository, **When** the developer runs the offboard command for that tool, **Then** the tool is removed from the repository configuration
2. **Given** a tool has been removed from the repository, **When** sync runs on another machine, **Then** the developer is notified that the tool is no longer managed and optionally prompted to uninstall it
3. **Given** a developer chooses to uninstall a removed tool, **When** the uninstall completes, **Then** the tool is removed from the machine and any related configurations are cleaned up

---

### User Story 5 - Define and Share Custom Scripts (Priority: P3)

A developer creates useful automation scripts for their workflow and wants to make them available across all their machines in a consistent location.

**Why this priority**: Script management is a valuable enhancement but not critical for the core synchronization functionality. Developers can manually manage scripts if needed.

**Independent Test**: Can be tested by adding a custom script to the repository, syncing to another machine, and verifying the script is available and executable in the expected location.

**Acceptance Scenarios**:

1. **Given** a developer has created a new script, **When** they add it to the managed scripts directory, **Then** the script is tracked in the repository
2. **Given** a script exists in the repository, **When** sync runs on another machine, **Then** the script is copied to the appropriate location and made executable
3. **Given** a script has been modified in the repository, **When** sync runs, **Then** the updated version replaces the old version on all machines

---

### Edge Cases

- What happens when a tool installation fails during sync? The sync process should log the error, continue with remaining tools, and provide a summary at the end showing which tools failed.
- How does the system handle platform-specific tools? Tools can be tagged with specific platform requirements (e.g., macOS-only, Linux-only, or cross-platform), and sync should only attempt to install tools compatible with the current operating system. Tools without platform specification are assumed to be cross-platform.
- What happens when the same logical tool uses different package names on different platforms? The configuration should support platform-specific installation commands while maintaining a single tool entry.
- What happens when the bootstrap script is run on a machine that already has the CLI installed? The script should detect the existing installation and offer to update or reinstall.
- How does the system handle network failures during sync? The sync should be resumable and not leave the system in a broken state if interrupted.
- What happens when dotfiles contain sensitive data like API keys? The system should warn users about committing sensitive data and support integration with secret management tools.
- How are conflicting changes from multiple machines handled? Since dotfiles use symlinks, conflicts are handled at the git repository level. When pulling updates, git will detect merge conflicts which the developer must resolve before the symlinked files are updated.
- What happens if a symlink is broken or deleted? The sync command should detect broken symlinks and offer to recreate them.
- What happens if git authentication is not configured? Bootstrap and sync operations that require git access will fail with clear error messages directing users to configure SSH keys or HTTPS credentials. The bootstrap script should prefer HTTPS URLs with credential caching for simpler setup, with SSH as an advanced option.

## Requirements

### Functional Requirements

- **FR-001**: System MUST provide a bootstrap script stored in the repository and accessible via GitHub raw URL that can install the CLI on a fresh machine
- **FR-002**: System MUST support tracking and syncing dotfiles between machines using symlinks from the home directory to repository files
- **FR-019**: System MUST handle pre-existing dotfiles by prompting the user to backup and replace, merge, or skip when establishing symlinks
- **FR-003**: System MUST allow developers to register tools for installation across machines with explicit installation commands, optional version check commands (e.g., --version, -v), optional version specification (specific version or "latest"), and optional platform constraints
- **FR-004**: System MUST allow developers to unregister tools that are no longer needed
- **FR-005**: System MUST sync registered tools, installing missing ones on the current machine using the specified installation commands and versions
- **FR-020**: System MUST execute platform-specific installation commands only on compatible platforms
- **FR-016**: System MUST support tools without version specification for items that are not versioned
- **FR-017**: System MUST detect version mismatches by executing the configured version check command and comparing output with the configured version, then update tools when versions differ
- **FR-021**: System MUST support configurable version check commands per tool to accommodate different version flag conventions
- **FR-006**: System MUST detect and report when a tool installation fails
- **FR-007**: System MUST handle conflicts when both local and remote versions of a file have been modified
- **FR-008**: System MUST support managing custom scripts that should be available across all machines
- **FR-009**: System MUST preserve existing configurations when bootstrapping a machine that has partial setup
- **FR-010**: System MUST integrate with standard version control workflows (commit, push, pull)
- **FR-011**: System MUST track which tools are platform-specific (with optional platform constraints like macOS, Linux, Windows) and only install compatible tools on the current operating system
- **FR-018**: System MUST support platform-specific installation commands for the same logical tool across different platforms
- **FR-012**: System MUST provide clear feedback during sync operations, showing what is being installed or updated
- **FR-013**: System MUST be resumable if interrupted during sync operations
- **FR-014**: System MUST store tool and configuration metadata in a YAML format that can be edited directly with support for inline comments and documentation
- **FR-015**: System MUST support dry-run mode to preview changes without applying them

### Key Entities

- **Tool**: Represents a development tool or application to be installed across machines. Attributes include name, explicit installation command per platform (e.g., "brew install X" for macOS, "apt install Y" for Linux), optional version check command (e.g., "tool --version"), optional platform constraints (macOS, Linux, Windows, or cross-platform), version specification (specific version, "latest", or unversioned), and currently installed version.
- **Dotfile**: Represents a configuration file (e.g., .bashrc, .vimrc) that should be synchronized across machines via symlinks. Attributes include file path in repository, symlink target path in home directory, and last modified timestamp.
- **Script**: Represents a custom automation script to be shared across machines. Attributes include script name, content, target location, and execution permissions.
- **Machine Profile**: Represents a specific machine in the developer's environment. Attributes include machine identifier, operating system, installed tools with their versions, and last sync timestamp.
- **Configuration Manifest**: Represents the YAML configuration file that defines all tools, dotfiles, and scripts to be managed. Contains metadata about the entire development environment setup including version specifications, platform constraints, and inline documentation comments.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Developers can bootstrap a complete development environment on a new machine in under 15 minutes (excluding large download times)
- **SC-002**: Developers can add a new tool on one machine and have it available on other machines with no more than 3 commands total (onboard, push, sync)
- **SC-003**: 90% of sync operations complete successfully without manual intervention
- **SC-004**: Developers can identify what will change before applying a sync (via dry-run mode)
- **SC-005**: Time spent manually maintaining configurations across machines is reduced by 80%
- **SC-006**: Conflict resolution workflows are clear and can be completed in under 2 minutes per conflict
- **SC-007**: Configuration manifest is human-readable and can be edited directly without requiring CLI commands

## Assumptions

- Developers using this CLI have basic familiarity with version control systems (git)
- Machines have internet connectivity to access the remote repository and download tools
- Developers have necessary permissions to install software on their machines
- The primary target platforms are Unix-like systems (macOS, Linux), with Windows support as a potential future enhancement
- Tool installation supports common package managers (homebrew, apt, yum, etc.)
- The remote repository is hosted on a standard git hosting service (GitHub, GitLab, Bitbucket, etc.)
- Developers are comfortable using command-line interfaces
- Most tools can be installed via standard package managers or downloadable installers

## Dependencies

- The system depends on git being available on the target machine for repository operations
- The bootstrap script must be accessible via GitHub raw URL (requires repository to be hosted on GitHub)
- Tool installations depend on platform-specific package managers being available
- Network connectivity is required for initial sync and when pulling updates from the remote repository

## Out of Scope

- Graphical user interface (GUI) for the CLI
- Automated backup and restore of application data (only configurations)
- Management of operating system settings and preferences
- Real-time synchronization between machines (sync is manual or scheduled)
- Multi-user collaboration on the same development environment configuration
- Automated rollback of individual tool installations (rollback is supported via git history of the entire configuration manifest)
