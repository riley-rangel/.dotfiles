/**
 * Type Definitions for Dotfiles CLI Configuration
 * 
 * This module defines all TypeScript interfaces and types used throughout the CLI.
 * These are pure type definitions with no runtime dependencies.
 * 
 * @module models/config
 */

/**
 * Supported operating system platforms
 */
export type Platform = 'macos' | 'linux' | 'windows';

/**
 * Tool entity representing a development tool to install/manage
 */
export interface Tool<T extends Platform = Platform> {
  /** Unique tool identifier (e.g., "node", "vim", "docker") */
  name: string;
  
  /** Optional platform constraints. Omit for cross-platform tools. */
  platforms?: T[];
  
  /** Installation commands per platform */
  install: Record<T, string>;
  
  /** Optional uninstall commands per platform (inferred if omitted) */
  uninstall?: Record<T, string>;
  
  /** Optional command to check installed version (e.g., "node --version") */
  version_check?: string;
  
  /** Optional desired version (semver string or 'latest') */
  version?: string | 'latest';
  
  /** Optional human-readable description */
  description?: string;
}

/**
 * Dotfiles configuration for STOW-based symlink management
 */
export interface DotfilesConfig {
  /** Directory containing dotfiles (relative to repo root) */
  source_dir: string;
  
  /** List of dotfiles to manage */
  files: string[];
  
  /** Optional STOW command flags */
  stow_options?: string[];
}

/**
 * Custom automation script to be deployed across machines
 */
export interface Script {
  /** Unique script identifier */
  name: string;
  
  /** Path to script in repository */
  source: string;
  
  /** Deployment location on machine */
  target: string;
  
  /** Whether to set executable permission */
  executable?: boolean;
  
  /** Optional platform constraints */
  platforms?: Platform[];
  
  /** Optional human-readable description */
  description?: string;
}

/**
 * Root configuration object representing the entire development environment setup
 */
export interface ConfigManifest {
  /** Manifest schema version (e.g., "1.0") */
  version: string;
  
  /** Registered tools to install/manage */
  tools: Tool[];
  
  /** Dotfile configuration */
  dotfiles: DotfilesConfig;
  
  /** Custom scripts to deploy */
  scripts: Script[];
  
  /** Optional metadata */
  metadata?: {
    last_updated?: string;
    description?: string;
  };
}

/**
 * Runtime representation of a managed dotfile with symlink information
 */
export interface Dotfile {
  /** Path in repository (e.g., "dotfiles/.bashrc") */
  repo_path: string;
  
  /** Symlink destination (e.g., "/home/user/.bashrc") */
  target_path: string;
  
  /** Current link status */
  is_linked: boolean;
  
  /** Conflict description if exists */
  conflict?: string;
  
  /** Last modification timestamp */
  last_modified?: Date;
}

/**
 * Sync operation state for resume capability
 */
export interface SyncState {
  /** Start timestamp */
  started_at: Date;
  
  /** Completed item names: ["node", "vim", ".bashrc"] */
  completed: string[];
  
  /** Failed items with errors */
  failed: Array<{ item: string; error: string }>;
}

/**
 * Result types for operations
 */
export interface Result<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface SyncResult {
  success: boolean;
  tools: { installed: number; updated: number; skipped: number; failed: number };
  dotfiles: { linked: number; conflicts: number };
  scripts: { deployed: number };
  duration_ms: number;
}
