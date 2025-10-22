import { describe, it, expect } from 'vitest';
import type { 
  ConfigManifest, 
  Tool, 
  Script, 
  DotfilesConfig, 
  Platform,
  SyncState,
  SyncResult,
  Result
} from '../../../src/models/config.js';

describe('Config Types', () => {
  it('should define Platform type correctly', () => {
    const platforms: Platform[] = ['macos', 'linux', 'windows'];
    expect(platforms).toHaveLength(3);
  });

  it('should define Tool interface correctly', () => {
    const tool: Tool<'macos' | 'linux'> = {
      name: 'node',
      platforms: ['macos', 'linux'],
      install: {
        macos: 'brew install node',
        linux: 'sudo apt-get install nodejs',
      },
      version_check: 'node --version',
      version: '18.16.0',
      description: 'JavaScript runtime'
    };

    expect(tool.name).toBe('node');
    expect(tool.platforms).toEqual(['macos', 'linux']);
  });

  it('should define Script interface correctly', () => {
    const script: Script = {
      name: 'backup-db',
      source: './scripts/backup-db.sh',
      target: '~/bin/backup-db',
      executable: true,
      platforms: ['macos', 'linux'],
      description: 'Database backup utility'
    };

    expect(script.name).toBe('backup-db');
    expect(script.executable).toBe(true);
  });

  it('should define DotfilesConfig interface correctly', () => {
    const config: DotfilesConfig = {
      source_dir: './dotfiles',
      files: ['.bashrc', '.vimrc'],
      stow_options: ['--no-folding']
    };

    expect(config.source_dir).toBe('./dotfiles');
    expect(config.files).toEqual(['.bashrc', '.vimrc']);
  });

  it('should define ConfigManifest interface correctly', () => {
    const manifest: ConfigManifest = {
      version: '1.0',
      tools: [],
      dotfiles: {
        source_dir: './dotfiles',
        files: []
      },
      scripts: [],
      metadata: {
        description: 'My dev environment'
      }
    };

    expect(manifest.version).toBe('1.0');
    expect(manifest.tools).toEqual([]);
  });

  it('should define SyncState interface correctly', () => {
    const state: SyncState = {
      started_at: new Date(),
      completed: ['node', 'vim'],
      failed: [{ item: 'docker', error: 'Permission denied' }]
    };

    expect(state.completed).toEqual(['node', 'vim']);
    expect(state.failed).toHaveLength(1);
  });

  it('should define Result interface correctly', () => {
    const result: Result<string> = {
      success: true,
      data: 'test data'
    };

    expect(result.success).toBe(true);
    expect(result.data).toBe('test data');
  });

  it('should define SyncResult interface correctly', () => {
    const result: SyncResult = {
      success: true,
      tools: { installed: 5, updated: 2, skipped: 1, failed: 0 },
      dotfiles: { linked: 3, conflicts: 0 },
      scripts: { deployed: 2 },
      duration_ms: 5000
    };

    expect(result.success).toBe(true);
    expect(result.tools.installed).toBe(5);
    expect(result.duration_ms).toBe(5000);
  });
});
