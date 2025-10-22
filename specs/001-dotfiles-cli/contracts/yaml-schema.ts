/**
 * YAML Configuration Schema
 *
 * Zod schemas for validating config.yaml manifest file.
 * This file defines the structure and validation rules for the dotfiles configuration.
 *
 * @module schemas/manifest
 */

import { z } from "zod";

// ============================================================================
// Platform & Version Types
// ============================================================================

/**
 * Supported operating system platforms
 */
export const PlatformEnum = z.enum(["macos", "linux", "windows"]);
export type Platform = z.infer<typeof PlatformEnum>;

/**
 * Version specification - either semver string or 'latest'
 */
export const VersionSchema = z.union([
  z
    .string()
    .regex(
      /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/,
      "Version must be valid semver (e.g., 1.2.3, 1.2.3-beta.1)",
    ),
  z.literal("latest"),
]);

// ============================================================================
// Tool Schema
// ============================================================================

/**
 * Tool entity representing a development tool to install/manage
 *
 * @example
 * {
 *   name: "node",
 *   platforms: ["macos", "linux"],
 *   install: {
 *     macos: "brew install node@18",
 *     linux: "curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs"
 *   },
 *   version_check: "node --version",
 *   version: "18.16.0",
 *   description: "JavaScript runtime"
 * }
 */
export const ToolSchema = z
  .object({
    /**
     * Unique tool identifier (e.g., "node", "vim", "docker")
     */
    name: z
      .string()
      .min(1, "Tool name required")
      .regex(/^[a-zA-Z0-9_-]+$/, "Tool name must be alphanumeric with hyphens/underscores"),

    /**
     * Optional platform constraints. Omit for cross-platform tools.
     */
    platforms: z
      .array(PlatformEnum)
      .min(1, "If platforms specified, must include at least one")
      .optional(),

    /**
     * Installation commands per platform
     * Must include command for each supported platform
     */
    install: z
      .record(PlatformEnum, z.string().min(1, "Install command cannot be empty"))
      .refine(
        (data) => Object.keys(data).length > 0,
        "At least one platform install command required",
      ),

    /**
     * Optional uninstall commands per platform
     * If omitted, uninstall command will be inferred from install command
     * Use explicit uninstall for custom cleanup or when inference won't work
     */
    uninstall: z
      .record(PlatformEnum, z.string().min(1, "Uninstall command cannot be empty"))
      .optional(),

    /**
     * Optional command to check installed version (e.g., "node --version")
     */
    version_check: z.string().min(1, "Version check command cannot be empty").optional(),

    /**
     * Optional desired version (semver string or 'latest')
     */
    version: VersionSchema.optional(),

    /**
     * Optional human-readable description
     */
    description: z.string().optional(),
  })
  .refine(
    (data) => {
      // If platforms specified, install commands must exist for those platforms
      if (data.platforms && data.platforms.length > 0) {
        const platforms = new Set(data.platforms);
        const installPlatforms = new Set(Object.keys(data.install));
        return data.platforms.every((p) => installPlatforms.has(p));
      }
      return true;
    },
    {
      message: "Install commands must be provided for all specified platforms",
      path: ["install"],
    },
  );

export type Tool = z.infer<typeof ToolSchema>;

// ============================================================================
// Dotfiles Configuration Schema
// ============================================================================

/**
 * Dotfiles configuration for STOW-based symlink management
 *
 * @example
 * {
 *   source_dir: "./dotfiles",
 *   files: [".bashrc", ".vimrc", ".gitconfig"],
 *   stow_options: ["--no-folding"]
 * }
 */
export const DotfilesConfigSchema = z.object({
  /**
   * Directory containing dotfiles (STOW package directory)
   * Relative to repository root
   */
  source_dir: z
    .string()
    .default("./dotfiles")
    .refine(
      (path) => !path.includes(".."),
      "Source directory cannot contain parent directory references",
    ),

  /**
   * List of dotfiles to manage (paths relative to source_dir)
   */
  files: z
    .array(
      z
        .string()
        .min(1, "Dotfile path cannot be empty")
        .refine(
          (path) => !path.includes(".."),
          "Dotfile path cannot contain parent directory references",
        ),
    )
    .min(1, "At least one dotfile required"),

  /**
   * Optional additional flags for STOW command (e.g., ["--no-folding"])
   */
  stow_options: z.array(z.string()).optional(),
});

export type DotfilesConfig = z.infer<typeof DotfilesConfigSchema>;

// ============================================================================
// Script Schema
// ============================================================================

/**
 * Script entity representing a custom script to deploy
 *
 * @example
 * {
 *   name: "backup-db",
 *   source: "./scripts/backup-db.sh",
 *   target: "~/bin/backup-db",
 *   executable: true,
 *   platforms: ["macos", "linux"],
 *   description: "Database backup utility"
 * }
 */
export const ScriptSchema = z.object({
  /**
   * Unique script identifier
   */
  name: z
    .string()
    .min(1, "Script name required")
    .regex(/^[a-zA-Z0-9_-]+$/, "Script name must be alphanumeric with hyphens/underscores"),

  /**
   * Source file path in repository (relative to repo root)
   */
  source: z
    .string()
    .min(1, "Source path required")
    .refine(
      (path) => !path.includes(".."),
      "Source path cannot contain parent directory references",
    ),

  /**
   * Deployment target path on machine
   * Supports ~ for home directory
   */
  target: z
    .string()
    .min(1, "Target path required")
    .refine(
      (path) => path.startsWith("~") || path.startsWith("/") || /^[A-Z]:\\/.test(path),
      "Target must be absolute path or use ~ for home directory",
    ),

  /**
   * Whether to set executable permission after deployment
   * Defaults to true
   */
  executable: z.boolean().default(true),

  /**
   * Optional platform constraints
   */
  platforms: z
    .array(PlatformEnum)
    .min(1, "If platforms specified, must include at least one")
    .optional(),

  /**
   * Optional human-readable description
   */
  description: z.string().optional(),
});

export type Script = z.infer<typeof ScriptSchema>;

// ============================================================================
// Configuration Manifest Schema (Root)
// ============================================================================

/**
 * Root configuration manifest schema
 *
 * @example
 * {
 *   version: "1.0",
 *   metadata: {
 *     description: "My development environment",
 *     last_updated: "2025-10-19T10:00:00Z"
 *   },
 *   tools: [...],
 *   dotfiles: {...},
 *   scripts: [...]
 * }
 */
export const ConfigManifestSchema = z
  .object({
    /**
     * Manifest schema version (major.minor format)
     */
    version: z.string().regex(/^\d+\.\d+$/, "Version must be in format X.Y (e.g., 1.0)"),

    /**
     * Optional metadata
     */
    metadata: z
      .object({
        /**
         * Last updated timestamp (ISO 8601)
         */
        last_updated: z.string().datetime().optional(),

        /**
         * Human-readable description
         */
        description: z.string().optional(),
      })
      .optional(),

    /**
     * Managed tools array
     */
    tools: z.array(ToolSchema).default([]),

    /**
     * Dotfiles configuration
     */
    dotfiles: DotfilesConfigSchema,

    /**
     * Managed scripts array
     */
    scripts: z.array(ScriptSchema).default([]),
  })
  .refine((data) => {
    // At least one of tools, dotfiles, or scripts must be non-empty
    return data.tools.length > 0 || data.dotfiles.files.length > 0 || data.scripts.length > 0;
  }, "Configuration must include at least one tool, dotfile, or script")
  .refine(
    (data) => {
      // Tool names must be unique
      const toolNames = data.tools.map((t) => t.name);
      return toolNames.length === new Set(toolNames).size;
    },
    {
      message: "Tool names must be unique",
      path: ["tools"],
    },
  )
  .refine(
    (data) => {
      // Script names must be unique
      const scriptNames = data.scripts.map((s) => s.name);
      return scriptNames.length === new Set(scriptNames).size;
    },
    {
      message: "Script names must be unique",
      path: ["scripts"],
    },
  );

export type ConfigManifest = z.infer<typeof ConfigManifestSchema>;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Validate and parse a config manifest
 *
 * @param data - Raw YAML data (parsed by js-yaml)
 * @returns Validated ConfigManifest
 * @throws ZodError if validation fails
 *
 * @example
 * import yaml from 'js-yaml';
 * import fs from 'fs/promises';
 *
 * const rawYaml = await fs.readFile('config.yaml', 'utf-8');
 * const data = yaml.load(rawYaml);
 * const config = validateConfigManifest(data);
 */
export function validateConfigManifest(data: unknown): ConfigManifest {
  return ConfigManifestSchema.parse(data);
}

/**
 * Safely validate config manifest and return errors
 *
 * @param data - Raw YAML data
 * @returns Success object or error details
 *
 * @example
 * const result = safeValidateConfigManifest(data);
 * if (!result.success) {
 *   console.error('Validation errors:', result.errors);
 * }
 */
export function safeValidateConfigManifest(
  data: unknown,
):
  | { success: true; data: ConfigManifest }
  | { success: false; errors: Array<{ path: string; message: string }> } {
  const result = ConfigManifestSchema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  return {
    success: false,
    errors: result.error.errors.map((err) => ({
      path: err.path.join("."),
      message: err.message,
    })),
  };
}

/**
 * Get schema version for migration support
 */
export const SCHEMA_VERSION = "1.0";

/**
 * Check if tool is compatible with given platform
 *
 * @param tool - Tool to check
 * @param platform - Platform to check against
 * @returns true if tool is compatible
 */
export function isToolCompatible(tool: Tool, platform: Platform): boolean {
  // If no platforms specified, tool is cross-platform
  if (!tool.platforms || tool.platforms.length === 0) {
    return true;
  }

  return tool.platforms.includes(platform);
}

/**
 * Check if script is compatible with given platform
 *
 * @param script - Script to check
 * @param platform - Platform to check against
 * @returns true if script is compatible
 */
export function isScriptCompatible(script: Script, platform: Platform): boolean {
  // If no platforms specified, script is cross-platform
  if (!script.platforms || script.platforms.length === 0) {
    return true;
  }

  return script.platforms.includes(platform);
}

/**
 * Infer uninstall command from install command
 *
 * Uses pattern matching to convert common package manager install commands
 * to their uninstall equivalents.
 *
 * @param installCmd - Installation command
 * @returns Inferred uninstall command
 *
 * @example
 * inferUninstallCommand("brew install node")
 * // Returns: "brew uninstall node"
 *
 * inferUninstallCommand("sudo apt-get install vim")
 * // Returns: "sudo apt-get remove vim"
 *
 * inferUninstallCommand("npm install -g typescript")
 * // Returns: "npm uninstall -g typescript"
 */
export function inferUninstallCommand(installCmd: string): string {
  // Package manager-specific mappings (different install vs uninstall keywords)
  const PM_MAPPINGS: Array<[RegExp, string]> = [
    [/\bapt-get\s+install\b/g, "apt-get remove"],
    [/\bapt\s+install\b/g, "apt remove"],
    [/\byum\s+install\b/g, "yum remove"],
    [/\bdnf\s+install\b/g, "dnf remove"],
  ];

  // Check package manager-specific patterns first
  for (const [pattern, replacement] of PM_MAPPINGS) {
    if (pattern.test(installCmd)) {
      return installCmd.replace(pattern, replacement);
    }
  }

  // Fall back to generic pattern replacement
  // Most package managers use "install" → "uninstall" pattern
  return installCmd.replace(/\binstall\b/g, "uninstall").replace(/\badd\b/g, "remove");
}

/**
 * Get uninstall command for a tool
 *
 * Returns explicit uninstall command if provided, otherwise infers from install command.
 *
 * @param tool - Tool configuration
 * @param platform - Platform to get uninstall command for
 * @returns Uninstall command for the specified platform
 *
 * @example
 * const tool = {
 *   name: "vim",
 *   install: { macos: "brew install vim" }
 * };
 * getUninstallCommand(tool, "macos")
 * // Returns: "brew uninstall vim" (inferred)
 */
export function getUninstallCommand(tool: Tool, platform: Platform): string {
  // Use explicit uninstall if provided
  if (tool.uninstall?.[platform]) {
    return tool.uninstall[platform];
  }

  // Otherwise infer from install command
  const installCmd = tool.install[platform];
  if (!installCmd) {
    throw new Error(`No install command for platform: ${platform}`);
  }

  return inferUninstallCommand(installCmd);
}

// ============================================================================
// Example Configuration
// ============================================================================

/**
 * Example valid configuration manifest for testing/documentation
 */
export const EXAMPLE_CONFIG: ConfigManifest = {
  version: "1.0",
  metadata: {
    description: "My development environment",
    last_updated: "2025-10-19T10:00:00Z",
  },
  tools: [
    {
      name: "node",
      platforms: ["macos", "linux"],
      install: {
        macos: "brew install node@18",
        linux: "sudo apt-get install nodejs",
      },
      // uninstall: auto-inferred from install commands
      version_check: "node --version",
      version: "18.16.0",
      description: "JavaScript runtime",
    },
    {
      name: "vim",
      install: {
        macos: "brew install vim",
        linux: "sudo apt-get install vim",
        windows: "choco install vim",
      },
      // uninstall: auto-inferred
      version_check: "vim --version | head -n1",
      version: "latest",
    },
    {
      name: "docker",
      platforms: ["linux"],
      install: {
        linux: "curl -fsSL https://get.docker.com | sh",
      },
      uninstall: {
        // Explicit uninstall for custom cleanup
        linux:
          "sudo apt-get remove docker-ce docker-ce-cli containerd.io && sudo rm -rf /var/lib/docker",
      },
      version_check: "docker --version",
      version: "latest",
      description: "Container runtime",
    },
  ],
  dotfiles: {
    source_dir: "./dotfiles",
    files: [".bashrc", ".vimrc", ".gitconfig", ".config/nvim/init.vim"],
    stow_options: ["--no-folding"],
  },
  scripts: [
    {
      name: "backup-db",
      source: "./scripts/backup-db.sh",
      target: "~/bin/backup-db",
      executable: true,
      platforms: ["macos", "linux"],
      description: "Database backup utility",
    },
  ],
};
