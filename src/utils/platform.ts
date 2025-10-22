/**
 * Platform Detection Utility
 * 
 * Provides platform detection and compatibility checking functions.
 * Detects current platform and validates tool/script compatibility.
 * 
 * @module utils/platform
 */

import os from 'node:os';
import type { Tool, Script, Platform } from '../models/config.js';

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
export function isToolCompatible<T extends Platform>(tool: Tool<T>, platform: Platform): boolean {
  if (!tool.platforms || tool.platforms.length === 0) return true;
  return (tool.platforms as Platform[]).includes(platform);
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
  return `${os.type()} ${os.release()}`;
}

/**
 * Get machine identifier (hostname)
 */
export function getMachineId(): string {
  return os.hostname();
}
