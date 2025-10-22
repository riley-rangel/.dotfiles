import { describe, it, expect } from 'vitest';
import {
  ToolSchema,
  ScriptSchema,
  DotfilesConfigSchema,
  ConfigManifestSchema,
  validateConfigManifest,
  safeValidateConfigManifest,
  inferUninstallCommand,
  getUninstallCommand,
  EXAMPLE_CONFIG,
  PlatformEnum,
  VersionSchema,
} from '../../../src/schemas/manifest.js';

describe('Zod Schemas', () => {
  describe('PlatformEnum', () => {
    it('should accept valid platforms', () => {
      expect(PlatformEnum.parse('macos')).toBe('macos');
      expect(PlatformEnum.parse('linux')).toBe('linux');
      expect(PlatformEnum.parse('windows')).toBe('windows');
    });

    it('should reject invalid platforms', () => {
      expect(() => PlatformEnum.parse('invalid')).toThrow();
      expect(() => PlatformEnum.parse('')).toThrow();
    });
  });

  describe('VersionSchema', () => {
    it('should accept valid semver versions', () => {
      expect(VersionSchema.parse('1.0.0')).toBe('1.0.0');
      expect(VersionSchema.parse('1.2.3-beta.1')).toBe('1.2.3-beta.1');
      expect(VersionSchema.parse('2.0.0+abc123')).toBe('2.0.0+abc123');
    });

    it('should accept "latest"', () => {
      expect(VersionSchema.parse('latest')).toBe('latest');
    });

    it('should reject invalid versions', () => {
      expect(() => VersionSchema.parse('1.0')).toThrow();
      expect(() => VersionSchema.parse('v1.0.0')).toThrow();
      expect(() => VersionSchema.parse('1.0.0.0')).toThrow();
    });
  });

  describe('ToolSchema', () => {
    it('should validate a minimal tool', () => {
      const tool = {
        name: 'vim',
        install: {
          macos: 'brew install vim',
          linux: 'apt install vim',
        },
      };

      const result = ToolSchema.parse(tool);
      expect(result.name).toBe('vim');
      expect(result.install.macos).toBe('brew install vim');
    });

    it('should validate a complete tool', () => {
      const tool = {
        name: 'node',
        platforms: ['macos', 'linux'],
        install: {
          macos: 'brew install node@18',
          linux: 'sudo apt-get install nodejs',
        },
        uninstall: {
          macos: 'brew uninstall node@18',
          linux: 'sudo apt-get remove nodejs',
        },
        version_check: 'node --version',
        version: '18.16.0',
        description: 'JavaScript runtime',
      };

      const result = ToolSchema.parse(tool);
      expect(result.name).toBe('node');
      expect(result.platforms).toEqual(['macos', 'linux']);
      expect(result.version).toBe('18.16.0');
    });

    it('should reject tool with invalid name', () => {
      const tool = {
        name: 'invalid-name!',
        install: { macos: 'brew install test' },
      };

      expect(() => ToolSchema.parse(tool)).toThrow();
    });

    it('should reject tool without install commands', () => {
      const tool = {
        name: 'vim',
        install: {},
      };

      expect(() => ToolSchema.parse(tool)).toThrow();
    });

    it('should reject tool with empty install command', () => {
      const tool = {
        name: 'vim',
        install: { macos: '' },
      };

      expect(() => ToolSchema.parse(tool)).toThrow();
    });

    it('should validate platform consistency', () => {
      const tool = {
        name: 'vim',
        platforms: ['macos', 'linux'],
        install: {
          macos: 'brew install vim',
          linux: 'apt install vim',
        },
      };

      expect(() => ToolSchema.parse(tool)).not.toThrow();
    });

    it('should reject platform inconsistency', () => {
      const tool = {
        name: 'vim',
        platforms: ['macos', 'linux'],
        install: {
          macos: 'brew install vim',
          // Missing linux install command
        },
      };

      expect(() => ToolSchema.parse(tool)).toThrow();
    });
  });

  describe('DotfilesConfigSchema', () => {
    it('should validate minimal dotfiles config', () => {
      const config = {
        source_dir: './dotfiles',
        files: ['.bashrc', '.vimrc'],
      };

      const result = DotfilesConfigSchema.parse(config);
      expect(result.source_dir).toBe('./dotfiles');
      expect(result.files).toEqual(['.bashrc', '.vimrc']);
    });

    it('should validate complete dotfiles config', () => {
      const config = {
        source_dir: './dotfiles',
        files: ['.bashrc', '.vimrc', '.gitconfig'],
        stow_options: ['--no-folding'],
      };

      const result = DotfilesConfigSchema.parse(config);
      expect(result.stow_options).toEqual(['--no-folding']);
    });

    it('should reject path with parent directory traversal', () => {
      const config = {
        source_dir: '../dotfiles',
        files: ['.bashrc'],
      };

      expect(() => DotfilesConfigSchema.parse(config)).toThrow();
    });

    it('should reject empty files array', () => {
      const config = {
        source_dir: './dotfiles',
        files: [],
      };

      expect(() => DotfilesConfigSchema.parse(config)).toThrow();
    });
  });

  describe('ScriptSchema', () => {
    it('should validate minimal script', () => {
      const script = {
        name: 'backup',
        source: './scripts/backup.sh',
        target: '~/bin/backup',
      };

      const result = ScriptSchema.parse(script);
      expect(result.name).toBe('backup');
      expect(result.executable).toBe(true); // default value
    });

    it('should validate complete script', () => {
      const script = {
        name: 'backup',
        source: './scripts/backup.sh',
        target: '~/bin/backup',
        executable: false,
        platforms: ['macos', 'linux'],
        description: 'Backup utility',
      };

      const result = ScriptSchema.parse(script);
      expect(result.executable).toBe(false);
      expect(result.platforms).toEqual(['macos', 'linux']);
    });

    it('should reject script with invalid name', () => {
      const script = {
        name: 'invalid-name!',
        source: './scripts/test.sh',
        target: '~/bin/test',
      };

      expect(() => ScriptSchema.parse(script)).toThrow();
    });

    it('should reject script with parent directory traversal in source', () => {
      const script = {
        name: 'backup',
        source: '../scripts/backup.sh',
        target: '~/bin/backup',
      };

      expect(() => ScriptSchema.parse(script)).toThrow();
    });
  });

  describe('ConfigManifestSchema', () => {
    it('should validate minimal manifest', () => {
      const manifest = {
        version: '1.0',
        dotfiles: {
          source_dir: './dotfiles',
          files: ['.bashrc'],
        },
      };

      const result = ConfigManifestSchema.parse(manifest);
      expect(result.version).toBe('1.0');
      expect(result.tools).toEqual([]); // default value
    });

    it('should validate complete manifest', () => {
      const manifest = {
        version: '1.0',
        metadata: {
          description: 'My dev environment',
          last_updated: '2025-10-19T10:00:00Z',
        },
        tools: [
          {
            name: 'vim',
            install: { macos: 'brew install vim' },
          },
        ],
        dotfiles: {
          source_dir: './dotfiles',
          files: ['.bashrc'],
        },
        scripts: [
          {
            name: 'backup',
            source: './scripts/backup.sh',
            target: '~/bin/backup',
          },
        ],
      };

      const result = ConfigManifestSchema.parse(manifest);
      expect(result.tools).toHaveLength(1);
      expect(result.scripts).toHaveLength(1);
    });

    it('should reject duplicate tool names', () => {
      const manifest = {
        version: '1.0',
        tools: [
          { name: 'vim', install: { macos: 'brew install vim' } },
          { name: 'vim', install: { macos: 'brew install vim' } },
        ],
        dotfiles: {
          source_dir: './dotfiles',
          files: ['.bashrc'],
        },
      };

      expect(() => ConfigManifestSchema.parse(manifest)).toThrow();
    });

    it('should reject duplicate script names', () => {
      const manifest = {
        version: '1.0',
        scripts: [
          { name: 'backup', source: './scripts/backup.sh', target: '~/bin/backup' },
          { name: 'backup', source: './scripts/backup2.sh', target: '~/bin/backup2' },
        ],
        dotfiles: {
          source_dir: './dotfiles',
          files: ['.bashrc'],
        },
      };

      expect(() => ConfigManifestSchema.parse(manifest)).toThrow();
    });

    it('should reject empty manifest', () => {
      const manifest = {
        version: '1.0',
        tools: [],
        dotfiles: {
          source_dir: './dotfiles',
          files: [],
        },
        scripts: [],
      };

      expect(() => ConfigManifestSchema.parse(manifest)).toThrow();
    });
  });

  describe('validateConfigManifest', () => {
    it('should validate and return parsed data', () => {
      const data = {
        version: '1.0',
        dotfiles: {
          source_dir: './dotfiles',
          files: ['.bashrc'],
        },
      };

      const result = validateConfigManifest(data);
      expect(result.version).toBe('1.0');
    });

    it('should throw on invalid data', () => {
      const data = { version: 'invalid' };

      expect(() => validateConfigManifest(data)).toThrow();
    });
  });

  describe('safeValidateConfigManifest', () => {
    it('should return success for valid data', () => {
      const data = {
        version: '1.0',
        dotfiles: {
          source_dir: './dotfiles',
          files: ['.bashrc'],
        },
      };

      const result = safeValidateConfigManifest(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.version).toBe('1.0');
      }
    });

    it('should return errors for invalid data', () => {
      const data = { version: 'invalid' };

      const result = safeValidateConfigManifest(data);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors.some(error => error.message.includes('Version must be in format X.Y'))).toBe(true);
      }
    });
  });

  describe('inferUninstallCommand', () => {
    it('should infer brew uninstall', () => {
      const result = inferUninstallCommand('brew install node');
      expect(result).toBe('brew uninstall node');
    });

    it('should infer apt-get remove', () => {
      const result = inferUninstallCommand('sudo apt-get install vim');
      expect(result).toBe('sudo apt-get remove vim');
    });

    it('should infer npm uninstall', () => {
      const result = inferUninstallCommand('npm install -g typescript');
      expect(result).toBe('npm uninstall -g typescript');
    });

    it('should handle generic install to uninstall', () => {
      const result = inferUninstallCommand('some-package-manager install package');
      expect(result).toBe('some-package-manager uninstall package');
    });
  });

  describe('getUninstallCommand', () => {
    it('should return explicit uninstall command', () => {
      const tool = {
        name: 'vim',
        install: { macos: 'brew install vim' },
        uninstall: { macos: 'brew uninstall vim --force' },
      };

      const result = getUninstallCommand(tool, 'macos');
      expect(result).toBe('brew uninstall vim --force');
    });

    it('should infer uninstall command when not explicit', () => {
      const tool = {
        name: 'vim',
        install: { macos: 'brew install vim' },
      };

      const result = getUninstallCommand(tool, 'macos');
      expect(result).toBe('brew uninstall vim');
    });

    it('should throw when no install command for platform', () => {
      const tool = {
        name: 'vim',
        install: { macos: 'brew install vim' },
      };

      expect(() => getUninstallCommand(tool, 'linux')).toThrow();
    });
  });

  describe('EXAMPLE_CONFIG', () => {
    it('should validate successfully', () => {
      expect(() => ConfigManifestSchema.parse(EXAMPLE_CONFIG)).not.toThrow();
    });

    it('should have expected structure', () => {
      expect(EXAMPLE_CONFIG.version).toBe('1.0');
      expect(EXAMPLE_CONFIG.tools).toHaveLength(3);
      expect(EXAMPLE_CONFIG.scripts).toHaveLength(1);
      expect(EXAMPLE_CONFIG.dotfiles.files).toHaveLength(4);
    });
  });
});
