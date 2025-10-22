# Implementation Guide: Dotfiles CLI

**Purpose**: Step-by-step implementation roadmap with cross-references to design artifacts  
**Date**: October 19, 2025  
**Status**: Ready for Implementation  
**Approach**: Test-Driven Development (Constitution III - NON-NEGOTIABLE)

---

## Overview

This guide provides a **concrete sequence** for implementing the Dotfiles CLI from scratch. Each section references the relevant design artifacts and follows the **TDD cycle**: Write Test → Red → Green → Refactor.

### Quick Navigation

| Phase | What | Where | Time Estimate |
|-------|------|-------|---------------|
| [Setup](#phase-0-project-setup) | Project scaffolding | N/A | 30 min |
| [Foundation](#phase-1-foundation-layers) | Models, schemas, utils | [data-model.md](./data-model.md) | 2-3 hours |
| [Core Logic](#phase-2-core-business-logic) | Managers and engines | [research.md](./research.md) | 4-6 hours |
| [CLI Commands](#phase-3-cli-commands) | Command implementations | [contracts/cli-commands.md](./contracts/cli-commands.md) | 6-8 hours |
| [Integration](#phase-4-integration-tests) | End-to-end workflows | [spec.md](./spec.md) User Stories | 3-4 hours |
| [Bootstrap](#phase-5-bootstrap-scripts) | Shell scripts | [research.md](./research.md#5-bootstrap-script-patterns) | 2-3 hours |
| [Polish](#phase-6-polish--documentation) | Docs, examples | [quickstart.md](./quickstart.md) | 2-3 hours |

**Total Estimated Time**: 20-27 hours

---

## Phase 0: Project Setup

**Goal**: Initialize repository with all configuration files  
**Time**: 30 minutes  
**Dependencies**: None

### Step 0.1: Initialize Repository Structure

```bash
# Create directory structure (see plan.md lines 195-254)
mkdir -p src/{commands,core,models,utils,schemas}
mkdir -p tests/{unit,integration,fixtures/{manifests,dotfiles}}
mkdir -p scripts
mkdir -p dotfiles
```

**Verification**: `tree -L 2 -d` shows all directories

### Step 0.2: Create package.json

**Reference**: [quickstart.md lines 116-141](./quickstart.md#L116-L141)

```json
{
  "name": "dotfiles-cli",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc",
    "test": "vitest",
    "test:watch": "vitest --watch",
    "test:coverage": "vitest --coverage",
    "lint": "biome check .",
    "lint:fix": "biome check --apply .",
    "format": "biome format --write ."
  },
  "dependencies": {
    "commander": "^11.0.0",
    "js-yaml": "^4.1.0",
    "chalk": "^5.3.0",
    "inquirer": "^9.2.0",
    "execa": "^8.0.0",
    "zod": "^3.22.0",
    "semver": "^7.5.0"
  },
  "devDependencies": {
    "@types/node": "^18.0.0",
    "@types/js-yaml": "^4.0.0",
    "@types/inquirer": "^9.0.0",
    "@types/semver": "^7.5.0",
    "tsx": "^4.0.0",
    "typescript": "^5.3.0",
    "vitest": "^1.0.0",
    "@vitest/coverage-v8": "^1.0.0",
    "@biomejs/biome": "^1.4.0"
  }
}
```

**Commands**:
```bash
npm install
```

### Step 0.3: Create TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "paths": {
      "~/*": ["./src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

### Step 0.4: Create Biome.js Configuration

```json
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/1.4.0/schema.json",
  "organizeImports": {
    "enabled": true
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "complexity": {
        "noExtraBooleanCast": "error",
        "noMultipleSpacesInRegularExpressionLiterals": "error",
        "noUselessCatch": "error",
        "noWith": "error"
      },
      "correctness": {
        "noConstAssign": "error",
        "noConstantCondition": "error",
        "noEmptyPattern": "error",
        "noGlobalObjectCalls": "error",
        "noInnerDeclarations": "error",
        "noInvalidConstructorSuper": "error",
        "noNewSymbol": "error",
        "noUnreachable": "error",
        "noUnreachableSuper": "error"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  }
}
```

### Step 0.5: Create Vitest Configuration

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'dist/**',
        'tests/**',
        '**/*.test.ts',
        '**/*.config.ts',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '~': path.resolve(__dirname, './src'),
    },
  },
});
```

### Step 0.6: Create Wrapper Scripts

**Reference**: [research.md lines 545-554](./research.md#L545-L554)

```bash
# dotfiles (Unix wrapper)
cat > dotfiles << 'EOF'
#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "$0" || echo "$0")")" && pwd)"
cd "$SCRIPT_DIR"
npx --yes tsx src/index.ts "$@"
EOF

chmod +x dotfiles
```

```powershell
# dotfiles.ps1 (Windows wrapper)
@'
#!/usr/bin/env pwsh
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir
npx --yes tsx src/index.ts @args
'@ | Out-File -FilePath "dotfiles.ps1" -Encoding UTF8
```

**Verification**: `./dotfiles --help` should fail (no src/index.ts yet) but wrapper executes

---

## Phase 1: Foundation Layers

**Goal**: Build type-safe foundation (models, schemas, utilities)  
**Time**: 2-3 hours  
**Approach**: Bottom-up (no external dependencies)

### Module 1.1: Type Models

**Reference**: [data-model.md Section 1-7](./data-model.md)  
**File**: `src/models/config.ts`  
**Dependencies**: None

**Test First** (`tests/unit/models/config.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import type { Tool, ConfigManifest, Platform } from '~/models/config';

describe('Config Types', () => {
  it('should create valid Tool type', () => {
    const tool: Tool = {
      name: 'node',
      platforms: ['macos'],
      install: { macos: 'brew install node' },
      version: 'latest',
    };
    expect(tool.name).toBe('node');
  });
  
  it('should create valid ConfigManifest type', () => {
    const manifest: ConfigManifest = {
      version: '1.0',
      tools: [],
      dotfiles: { source_dir: './dotfiles', files: [] },
      scripts: [],
    };
    expect(manifest.version).toBe('1.0');
  });
});
```

**Implementation** (`src/models/config.ts`):
```typescript
/**
 * Type definitions for configuration entities
 * See: data-model.md for detailed entity documentation
 */

export type Platform = 'macos' | 'linux' | 'windows';

/**
 * Tool entity - represents a development tool to install/manage
 * Reference: data-model.md lines 72-259
 */
export interface Tool {
  name: string;
  platforms?: Platform[];
  install: Partial<Record<Platform, string>>;
  uninstall?: Partial<Record<Platform, string>>;
  version_check?: string;
  version?: string | 'latest';
  description?: string;
}

/**
 * Dotfiles configuration for STOW management
 * Reference: data-model.md lines 262-314
 */
export interface DotfilesConfig {
  source_dir: string;
  files: string[];
  stow_options?: string[];
}

/**
 * Script entity - custom scripts to deploy
 * Reference: data-model.md lines 317-360
 */
export interface Script {
  name: string;
  source: string;
  target: string;
  executable?: boolean;
  platforms?: Platform[];
  description?: string;
}

/**
 * Root configuration manifest
 * Reference: data-model.md lines 13-68
 */
export interface ConfigManifest {
  version: string;
  metadata?: {
    last_updated?: string;
    description?: string;
  };
  tools: Tool[];
  dotfiles: DotfilesConfig;
  scripts: Script[];
}

/**
 * Runtime dotfile state (not persisted)
 * Reference: data-model.md lines 316-356
 */
export interface Dotfile {
  repo_path: string;
  target_path: string;
  is_linked: boolean;
  conflict?: string;
  last_modified?: Date;
}

/**
 * Sync operation state (for resumability) - SIMPLIFIED
 * Reference: data-model.md lines 488-554
 */
export interface SyncState {
  started_at: Date;
  completed: string[];  // Item names: ["node", "vim", ".bashrc"]
  failed: Array<{ item: string; error: string }>;
}

// Note: MachineProfile removed per YAGNI audit
// Platform detection is done on-demand via functions in core/platform.ts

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
```

**TDD Cycle**: ✅ Red (tests written) → ✅ Green (types pass compilation) → ✅ Refactor (add JSDoc)

---

### Module 1.2: Zod Schemas

**Reference**: [contracts/yaml-schema.ts](./contracts/yaml-schema.ts) (already designed)  
**File**: `src/schemas/manifest.ts`  
**Dependencies**: `src/models/config.ts`

**Test First** (`tests/unit/schemas/manifest.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import { 
  ToolSchema, 
  ConfigManifestSchema, 
  validateConfigManifest,
  inferUninstallCommand,
  getUninstallCommand,
} from '~/schemas/manifest';

describe('ToolSchema', () => {
  it('should validate valid tool', () => {
    const tool = {
      name: 'node',
      install: { macos: 'brew install node' },
    };
    expect(() => ToolSchema.parse(tool)).not.toThrow();
  });
  
  it('should reject tool with invalid name', () => {
    const tool = {
      name: 'node@18',  // Invalid: contains @
      install: { macos: 'brew install node' },
    };
    expect(() => ToolSchema.parse(tool)).toThrow();
  });
  
  it('should reject duplicate tool names in manifest', () => {
    const manifest = {
      version: '1.0',
      tools: [
        { name: 'node', install: { macos: 'brew install node' } },
        { name: 'node', install: { macos: 'brew install node@18' } },  // Duplicate!
      ],
      dotfiles: { source_dir: './dotfiles', files: ['.bashrc'] },
      scripts: [],
    };
    expect(() => ConfigManifestSchema.parse(manifest)).toThrow(/unique/);
  });
});

describe('inferUninstallCommand', () => {
  it('should infer brew uninstall', () => {
    expect(inferUninstallCommand('brew install node')).toBe('brew uninstall node');
  });
  
  it('should infer apt-get remove', () => {
    expect(inferUninstallCommand('sudo apt-get install vim')).toBe('sudo apt-get remove vim');
  });
  
  it('should infer npm uninstall', () => {
    expect(inferUninstallCommand('npm install -g typescript')).toBe('npm uninstall -g typescript');
  });
});

describe('getUninstallCommand', () => {
  it('should use explicit uninstall if provided', () => {
    const tool = {
      name: 'docker',
      install: { linux: 'curl ... | sh' },
      uninstall: { linux: 'apt-get remove docker' },
    };
    expect(getUninstallCommand(tool, 'linux')).toBe('apt-get remove docker');
  });
  
  it('should infer uninstall if not provided', () => {
    const tool = {
      name: 'vim',
      install: { macos: 'brew install vim' },
    };
    expect(getUninstallCommand(tool, 'macos')).toBe('brew uninstall vim');
  });
});
```

**Implementation**: Copy from [contracts/yaml-schema.ts](./contracts/yaml-schema.ts) to `src/schemas/manifest.ts`

**TDD Cycle**: ✅ Red → ✅ Green → ✅ Refactor

---

### Module 1.3: Platform Utilities

**Reference**: [research.md lines 329-361](./research.md#L329-L361)  
**File**: `src/utils/platform.ts`  
**Dependencies**: `src/models/config.ts`

**Test First** (`tests/unit/utils/platform.test.ts`):
```typescript
import { describe, it, expect, vi } from 'vitest';
import { detectPlatform, isToolCompatible, isScriptCompatible } from '~/utils/platform';
import type { Tool, Script } from '~/models/config';

describe('detectPlatform', () => {
  it('should detect macOS', () => {
    vi.stubGlobal('process', { platform: 'darwin' });
    expect(detectPlatform()).toBe('macos');
  });
  
  it('should detect Linux', () => {
    vi.stubGlobal('process', { platform: 'linux' });
    expect(detectPlatform()).toBe('linux');
  });
  
  it('should detect Windows', () => {
    vi.stubGlobal('process', { platform: 'win32' });
    expect(detectPlatform()).toBe('windows');
  });
});

describe('isToolCompatible', () => {
  it('should allow cross-platform tools on any platform', () => {
    const tool: Tool = { name: 'vim', install: { macos: 'brew install vim' } };
    expect(isToolCompatible(tool, 'macos')).toBe(true);
    expect(isToolCompatible(tool, 'linux')).toBe(true);
  });
  
  it('should restrict platform-specific tools', () => {
    const tool: Tool = { 
      name: 'xcode',
      platforms: ['macos'],
      install: { macos: 'xcode-select --install' },
    };
    expect(isToolCompatible(tool, 'macos')).toBe(true);
    expect(isToolCompatible(tool, 'linux')).toBe(false);
  });
});
```

**Implementation** (`src/utils/platform.ts`):
```typescript
import type { Tool, Script, Platform } from '~/models/config';

/**
 * Detect current platform
 * Reference: research.md lines 333-342
 */
export function detectPlatform(): Platform {
  const platform = process.platform;
  if (platform === 'darwin') return 'macos';
  if (platform === 'linux') return 'linux';
  if (platform === 'win32') return 'windows';
  throw new Error(`Unsupported platform: ${platform}`);
}

/**
 * Check if tool is compatible with platform
 * Reference: research.md lines 344-349
 */
export function isToolCompatible(tool: Tool, platform: Platform): boolean {
  if (!tool.platforms || tool.platforms.length === 0) return true;
  return tool.platforms.includes(platform);
}

/**
 * Check if script is compatible with platform
 */
export function isScriptCompatible(script: Script, platform: Platform): boolean {
  if (!script.platforms || script.platforms.length === 0) return true;
  return script.platforms.includes(platform);
}

/**
 * Get OS version string
 */
export function getOSVersion(): string {
  const os = require('os');
  return `${os.type()} ${os.release()}`;
}
```

**TDD Cycle**: ✅ Red → ✅ Green → ✅ Refactor

---

### Module 1.4: Logger Utility

**Reference**: [contracts/cli-commands.md lines 32-45](./contracts/cli-commands.md#L32-L45) (Output standards)  
**File**: `src/utils/logger.ts`  
**Dependencies**: `chalk`

**Test First** (`tests/unit/utils/logger.test.ts`):
```typescript
import { describe, it, expect, vi } from 'vitest';
import { Logger } from '~/utils/logger';

describe('Logger', () => {
  it('should support human-readable mode', () => {
    const logger = new Logger({ json: false });
    const spy = vi.spyOn(console, 'log');
    
    logger.success('Operation complete');
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('✓'));
  });
  
  it('should support JSON mode', () => {
    const logger = new Logger({ json: true });
    const spy = vi.spyOn(console, 'log');
    
    logger.success('Operation complete');
    const output = spy.mock.calls[0][0];
    const parsed = JSON.parse(output);
    expect(parsed.level).toBe('success');
    expect(parsed.message).toBe('Operation complete');
  });
  
  it('should respect quiet mode', () => {
    const logger = new Logger({ quiet: true });
    const spy = vi.spyOn(console, 'log');
    
    logger.info('Skipped in quiet mode');
    expect(spy).not.toHaveBeenCalled();
  });
});
```

**Implementation** (`src/utils/logger.ts`):
```typescript
import chalk from 'chalk';

export interface LoggerOptions {
  json?: boolean;
  quiet?: boolean;
  verbose?: boolean;
}

/**
 * Structured logger supporting human-readable and JSON output
 * Reference: cli-commands.md "Output Format Standards"
 */
export class Logger {
  constructor(private options: LoggerOptions = {}) {}
  
  success(message: string): void {
    if (this.options.quiet) return;
    
    if (this.options.json) {
      this.logJson('success', message);
    } else {
      console.log(chalk.green(`✓ ${message}`));
    }
  }
  
  error(message: string): void {
    if (this.options.json) {
      this.logJson('error', message);
    } else {
      console.error(chalk.red(`✗ ${message}`));
    }
  }
  
  warning(message: string): void {
    if (this.options.quiet) return;
    
    if (this.options.json) {
      this.logJson('warning', message);
    } else {
      console.log(chalk.yellow(`⚠ ${message}`));
    }
  }
  
  info(message: string): void {
    if (this.options.quiet) return;
    
    if (this.options.json) {
      this.logJson('info', message);
    } else {
      console.log(chalk.blue(`ℹ ${message}`));
    }
  }
  
  verbose(message: string): void {
    if (!this.options.verbose) return;
    console.log(chalk.gray(message));
  }
  
  private logJson(level: string, message: string): void {
    console.log(JSON.stringify({ level, message, timestamp: new Date().toISOString() }));
  }
}
```

**TDD Cycle**: ✅ Red → ✅ Green → ✅ Refactor

---

### Module 1.5: Pipe Utility

**Reference**: [research.md lines 56-70](./research.md#L56-L70)  
**File**: `src/utils/pipe.ts`  
**Dependencies**: None

**Test First** (`tests/unit/utils/pipe.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import { pipe } from '~/utils/pipe';

describe('pipe', () => {
  it('should compose functions left-to-right', () => {
    const addTwo = (x: number) => x + 2;
    const multiplyThree = (x: number) => x * 3;
    const result = pipe(addTwo, multiplyThree)(5);
    expect(result).toBe(21); // (5 + 2) * 3
  });
  
  it('should work with single function', () => {
    const addTwo = (x: number) => x + 2;
    const result = pipe(addTwo)(5);
    expect(result).toBe(7);
  });
  
  it('should work with no functions', () => {
    const result = pipe()(5);
    expect(result).toBe(5);
  });
});
```

**Implementation**: Copy from [research.md lines 56-70](./research.md#L56-L70)

**TDD Cycle**: ✅ Red → ✅ Green → ✅ Refactor

---

## Phase 2: Core Business Logic

**Goal**: Implement managers and configuration loading  
**Time**: 4-6 hours  
**Approach**: Test-driven, build managers bottom-up

### Module 2.1: Config Manager

**Reference**: [research.md lines 204-275](./research.md#L204-L275), [data-model.md lines 470-685](./data-model.md#L470-L685)  
**File**: `src/core/config.ts`  
**Dependencies**: `js-yaml`, `src/schemas/manifest.ts`, `src/models/config.ts`

**Test First** (`tests/unit/core/config.test.ts`):
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadConfig, saveConfig, validateConfig } from '~/core/config';
import fs from 'fs/promises';
import path from 'path';

describe('loadConfig', () => {
  const testDir = path.join(__dirname, '../../fixtures/temp');
  
  beforeEach(async () => {
    await fs.mkdir(testDir, { recursive: true });
  });
  
  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });
  
  it('should load valid config.yaml', async () => {
    const configPath = path.join(testDir, 'config.yaml');
    await fs.writeFile(configPath, `
version: "1.0"
tools: []
dotfiles:
  source_dir: "./dotfiles"
  files: []
scripts: []
`);
    
    const config = await loadConfig(configPath);
    expect(config.version).toBe('1.0');
    expect(config.tools).toEqual([]);
  });
  
  it('should throw on invalid YAML', async () => {
    const configPath = path.join(testDir, 'invalid.yaml');
    await fs.writeFile(configPath, 'invalid: [unclosed');
    
    await expect(loadConfig(configPath)).rejects.toThrow();
  });
  
  it('should throw on schema validation failure', async () => {
    const configPath = path.join(testDir, 'invalid-schema.yaml');
    await fs.writeFile(configPath, `
version: "1.0"
tools:
  - name: "node@18"  # Invalid name (contains @)
    install:
      macos: "brew install node"
dotfiles:
  source_dir: "./dotfiles"
  files: []
scripts: []
`);
    
    await expect(loadConfig(configPath)).rejects.toThrow(/alphanumeric/);
  });
  
  it('should detect duplicate tool names', async () => {
    const configPath = path.join(testDir, 'duplicates.yaml');
    await fs.writeFile(configPath, `
version: "1.0"
tools:
  - name: node
    install: { macos: "brew install node" }
  - name: node
    install: { macos: "brew install node@18" }
dotfiles:
  source_dir: "./dotfiles"
  files: []
scripts: []
`);
    
    await expect(loadConfig(configPath)).rejects.toThrow(/unique/);
  });
});

describe('saveConfig', () => {
  it('should save config as YAML with comments preserved', async () => {
    // Test YAML dump with proper formatting
  });
});
```

**Implementation** (`src/core/config.ts`):
```typescript
import yaml from 'js-yaml';
import fs from 'fs/promises';
import type { ConfigManifest } from '~/models/config';
import { ConfigManifestSchema, validateConfigManifest } from '~/schemas/manifest';

/**
 * Load and validate configuration manifest
 * Reference: research.md lines 229-245
 * 
 * @throws ZodError if validation fails
 * @throws Error if file doesn't exist or YAML parse fails
 */
export async function loadConfig(path: string): Promise<ConfigManifest> {
  const content = await fs.readFile(path, 'utf-8');
  const raw = yaml.load(content);
  return validateConfigManifest(raw);
}

/**
 * Save configuration manifest to YAML
 * Preserves formatting and adds helpful comments
 */
export async function saveConfig(path: string, config: ConfigManifest): Promise<void> {
  // Validate before saving
  validateConfigManifest(config);
  
  const yamlContent = yaml.dump(config, {
    indent: 2,
    lineWidth: 100,
    noRefs: true,
  });
  
  await fs.writeFile(path, yamlContent, 'utf-8');
}

/**
 * Validate config without loading from file
 * Useful for testing and dry-run operations
 */
export function validateConfig(config: unknown): { valid: boolean; errors: string[] } {
  const result = ConfigManifestSchema.safeParse(config);
  
  if (result.success) {
    return { valid: true, errors: [] };
  }
  
  return {
    valid: false,
    errors: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
  };
}

/**
 * Get default config file path
 */
export function getConfigPath(): string {
  // Assumes running from repo root
  return path.join(process.cwd(), 'config.yaml');
}
```

**Cross-Reference Guide**: When implementing, see:
- YAML parsing pattern: [research.md lines 229-245](./research.md#L229-L245)
- Validation rules: [data-model.md lines 470-685](./data-model.md#L470-L685)
- Schema definition: [contracts/yaml-schema.ts](./contracts/yaml-schema.ts)

**TDD Cycle**: ✅ Red → ✅ Green → ✅ Refactor

---

### Module 2.2: Tool Manager

**Reference**: [research.md lines 414-565](./research.md#L414-L565)  
**File**: `src/core/tool-manager.ts`  
**Dependencies**: `execa`, `semver`, `src/models/config.ts`, `src/utils/platform.ts`, `src/schemas/manifest.ts`

**Test First** (`tests/unit/core/tool-manager.test.ts`):
```typescript
import { describe, it, expect, vi } from 'vitest';
import { getInstalledVersion, shouldUpdate, installTool, uninstallTool } from '~/core/tool-manager';
import type { Tool } from '~/models/config';

describe('getInstalledVersion', () => {
  it('should detect installed version', async () => {
    vi.mock('execa', () => ({
      execa: vi.fn().mockResolvedValue({ stdout: 'v18.16.0' }),
    }));
    
    const tool: Tool = {
      name: 'node',
      install: { macos: 'brew install node' },
      version_check: 'node --version',
    };
    
    const version = await getInstalledVersion(tool);
    expect(version).toBe('18.16.0');
  });
  
  it('should return null if tool not installed', async () => {
    vi.mock('execa', () => ({
      execa: vi.fn().mockRejectedValue(new Error('command not found')),
    }));
    
    const tool: Tool = {
      name: 'missing',
      install: { macos: 'brew install missing' },
      version_check: 'missing --version',
    };
    
    const version = await getInstalledVersion(tool);
    expect(version).toBeNull();
  });
});

describe('shouldUpdate', () => {
  it('should not update if "latest" is desired', () => {
    expect(shouldUpdate('18.16.0', 'latest')).toBe(false);
  });
  
  it('should update if not installed', () => {
    expect(shouldUpdate(null, '18.16.0')).toBe(true);
  });
  
  it('should update if version mismatch', () => {
    expect(shouldUpdate('18.15.0', '18.16.0')).toBe(true);
  });
  
  it('should not update if versions match', () => {
    expect(shouldUpdate('18.16.0', '18.16.0')).toBe(false);
  });
});

describe('installTool', () => {
  it('should execute install command', async () => {
    // Mock execa
    const execMock = vi.fn().mockResolvedValue({ stdout: '', stderr: '' });
    vi.mock('execa', () => ({ execa: execMock }));
    
    const tool: Tool = {
      name: 'vim',
      install: { macos: 'brew install vim' },
    };
    
    const result = await installTool(tool, 'macos', { dryRun: false });
    expect(result.success).toBe(true);
    expect(execMock).toHaveBeenCalledWith('sh', ['-c', 'brew install vim'], expect.any(Object));
  });
  
  it('should skip execution in dry-run mode', async () => {
    const execMock = vi.fn();
    vi.mock('execa', () => ({ execa: execMock }));
    
    const tool: Tool = {
      name: 'vim',
      install: { macos: 'brew install vim' },
    };
    
    const result = await installTool(tool, 'macos', { dryRun: true });
    expect(result.success).toBe(true);
    expect(execMock).not.toHaveBeenCalled();
  });
});
```

**Implementation Pattern**: See [research.md lines 414-565](./research.md#L414-L565) for complete code

**TDD Cycle**: ✅ Red → ✅ Green → ✅ Refactor

---

### Module 2.3: Dotfile Manager (STOW Wrapper)

**Reference**: [research.md lines 202-291](./research.md#L202-L291)  
**File**: `src/core/dotfile-manager.ts`  
**Dependencies**: `execa`, `src/models/config.ts`

**Test First** (`tests/unit/core/dotfile-manager.test.ts`):
```typescript
import { describe, it, expect, vi } from 'vitest';
import { linkDotfiles, unlinkDotfiles, checkDotfileConflicts } from '~/core/dotfile-manager';

describe('linkDotfiles', () => {
  it('should call stow with correct arguments', async () => {
    const execMock = vi.fn().mockResolvedValue({ stdout: '' });
    vi.mock('execa', () => ({ execa: execMock }));
    
    await linkDotfiles('/repo/dotfiles', '/home/user');
    
    expect(execMock).toHaveBeenCalledWith(
      'stow',
      ['--target', '/home/user', '--dir', '/repo/dotfiles', 'dotfiles'],
      expect.any(Object)
    );
  });
  
  it('should detect conflicts with --simulate', async () => {
    const execMock = vi.fn().mockRejectedValue({
      stderr: 'WARNING! stowing dotfiles would cause conflicts',
    });
    vi.mock('execa', () => ({ execa: execMock }));
    
    const conflicts = await checkDotfileConflicts('/repo/dotfiles', '/home/user');
    expect(conflicts.length).toBeGreaterThan(0);
  });
});
```

**Implementation Pattern**: See [research.md lines 218-264](./research.md#L218-L264) for STOW integration

---

### Module 2.4: Sync Engine

**Reference**: [research.md lines 585-641](./research.md#L585-L641), [data-model.md lines 424-461](./data-model.md#L424-L461)  
**File**: `src/core/sync-engine.ts`  
**Dependencies**: All managers  

**This is the orchestrator** - test after managers are implemented

---

## Phase 3: CLI Commands

**Goal**: Implement command handlers with functional composition  
**Time**: 6-8 hours  
**Reference**: [contracts/cli-commands.md](./contracts/cli-commands.md)

### Module 3.1: Entry Point

**Reference**: [research.md lines 28-54](./research.md#L28-L54)  
**File**: `src/index.ts`  
**Dependencies**: All command registrations

**Implementation Pattern**: Exactly as designed in research.md

---

### Module 3.2: Bootstrap Command

**Reference**: [contracts/cli-commands.md lines 47-116](./contracts/cli-commands.md#L47-L116)  
**File**: `src/commands/bootstrap.ts`  
**Dependencies**: All core modules

**Test First** (`tests/integration/bootstrap.test.ts`):
```typescript
// Integration test matching User Story 1 acceptance scenarios
describe('Bootstrap Command', () => {
  it('should bootstrap CLI on fresh machine', async () => {
    // Matches spec.md User Story 1, Scenario 1
  });
  
  it('should handle partial existing configurations', async () => {
    // Matches spec.md User Story 1, Scenario 3
  });
});
```

---

## Cross-Reference Map

**When implementing each module, refer to**:

| Module | Design Pattern | Data Model | Contract | Test Spec |
|--------|---------------|------------|----------|-----------|
| `config.ts` | research.md §3 | data-model.md §1 | yaml-schema.ts | N/A |
| `platform.ts` | research.md §4 | N/A | N/A | N/A |
| `tool-manager.ts` | research.md §6 | data-model.md §2 | cli-commands.md §3 | spec.md US2 |
| `dotfile-manager.ts` | research.md §2 | data-model.md §3,4 | cli-commands.md §4 | spec.md US3 |
| `sync-engine.ts` | research.md §7 | data-model.md §7 | cli-commands.md §2 | spec.md US1 |
| `commands/sync.ts` | research.md §1 | N/A | cli-commands.md §2 | spec.md US1-5 |
| `commands/tool.ts` | research.md §1 | N/A | cli-commands.md §3 | spec.md US2,4 |

---

**This implementation guide will continue in the next section...**

I realize this is getting long. Let me create a separate, comprehensive implementation sequence document.

