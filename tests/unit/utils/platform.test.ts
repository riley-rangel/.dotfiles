import { describe, it, expect, vi } from 'vitest';
import { detectPlatform, isToolCompatible, isScriptCompatible, getOSVersion, getMachineId } from '../../../src/utils/platform.js';
import type { Tool, Script } from '../../../src/models/config.js';

describe('Platform Detection', () => {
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
    
    it('should throw error for unsupported platform', () => {
      vi.stubGlobal('process', { platform: 'freebsd' });
      expect(() => detectPlatform()).toThrow('Unsupported platform: freebsd');
    });
  });

  describe('isToolCompatible', () => {
    it('should allow cross-platform tools on any platform', () => {
      const tool: Tool = { 
        name: 'vim', 
        install: { macos: 'brew install vim', linux: 'apt install vim', windows: 'choco install vim' } 
      };
      expect(isToolCompatible(tool, 'macos')).toBe(true);
      expect(isToolCompatible(tool, 'linux')).toBe(true);
      expect(isToolCompatible(tool, 'windows')).toBe(true);
    });
    
    it('should restrict platform-specific tools', () => {
      const tool: Tool<'macos'> = { 
        name: 'xcode',
        platforms: ['macos'],
        install: { macos: 'xcode-select --install' },
      };
      expect(isToolCompatible(tool, 'macos')).toBe(true);
      expect(isToolCompatible(tool, 'linux')).toBe(false);
      expect(isToolCompatible(tool, 'windows')).toBe(false);
    });

    it('should allow tools with multiple specific platforms', () => {
      const tool: Tool<'macos' | 'linux'> = { 
        name: 'docker',
        platforms: ['macos', 'linux'],
        install: { 
          macos: 'brew install docker', 
          linux: 'apt install docker.io' 
        },
      };
      expect(isToolCompatible(tool, 'macos')).toBe(true);
      expect(isToolCompatible(tool, 'linux')).toBe(true);
      expect(isToolCompatible(tool, 'windows')).toBe(false);
    });
  });

  describe('isScriptCompatible', () => {
    it('should allow cross-platform scripts on any platform', () => {
      const script: Script = { 
        name: 'backup',
        source: './scripts/backup.sh',
        target: '~/bin/backup'
      };
      expect(isScriptCompatible(script, 'macos')).toBe(true);
      expect(isScriptCompatible(script, 'linux')).toBe(true);
      expect(isScriptCompatible(script, 'windows')).toBe(true);
    });
    
    it('should restrict platform-specific scripts', () => {
      const script: Script = { 
        name: 'windows-setup',
        source: './scripts/windows-setup.ps1',
        target: 'C:\\bin\\setup.ps1',
        platforms: ['windows']
      };
      expect(isScriptCompatible(script, 'windows')).toBe(true);
      expect(isScriptCompatible(script, 'macos')).toBe(false);
      expect(isScriptCompatible(script, 'linux')).toBe(false);
    });
  });

  describe('getOSVersion', () => {
    it('should return OS type and release', () => {
      const version = getOSVersion();
      expect(typeof version).toBe('string');
      expect(version).toContain(' ');
    });
  });

  describe('getMachineId', () => {
    it('should return hostname', () => {
      const machineId = getMachineId();
      expect(typeof machineId).toBe('string');
      expect(machineId.length).toBeGreaterThan(0);
    });
  });
});
