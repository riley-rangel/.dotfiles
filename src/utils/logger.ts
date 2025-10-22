/**
 * Structured Logger Utility
 * 
 * Provides structured logging with support for human-readable and JSON output modes.
 * Supports different log levels and respects quiet/verbose options.
 * 
 * @module utils/logger
 */

import chalk from 'chalk';

/**
 * Logger configuration options
 */
export interface LoggerOptions {
  /** Output in JSON format instead of human-readable */
  json?: boolean;
  
  /** Suppress non-error output */
  quiet?: boolean;
  
  /** Enable verbose output */
  verbose?: boolean;
}

/**
 * Structured logger supporting human-readable and JSON output
 * Reference: cli-commands.md "Output Format Standards"
 */
export class Logger {
  constructor(private options: LoggerOptions = {}) {}
  
  /**
   * Log success message with green checkmark
   */
  success(message: string): void {
    if (this.options.quiet) return;
    
    if (this.options.json) {
      this.logJson('success', message);
    } else {
      console.log(chalk.green(`✓ ${message}`));
    }
  }
  
  /**
   * Log error message with red X
   */
  error(message: string): void {
    if (this.options.json) {
      this.logJson('error', message);
    } else {
      console.error(chalk.red(`✗ ${message}`));
    }
  }
  
  /**
   * Log warning message with yellow warning symbol
   */
  warning(message: string): void {
    if (this.options.quiet) return;
    
    if (this.options.json) {
      this.logJson('warning', message);
    } else {
      console.log(chalk.yellow(`⚠ ${message}`));
    }
  }
  
  /**
   * Log info message with blue info symbol
   */
  info(message: string): void {
    if (this.options.quiet) return;
    
    if (this.options.json) {
      this.logJson('info', message);
    } else {
      console.log(chalk.blue(`ℹ ${message}`));
    }
  }
  
  /**
   * Log verbose message with gray text (only if verbose mode enabled and not quiet)
   */
  verbose(message: string): void {
    if (!this.options.verbose || this.options.quiet) return;
    console.log(chalk.gray(message));
  }
  
  /**
   * Output structured JSON log entry
   */
  private logJson(level: string, message: string): void {
    console.log(JSON.stringify({ level, message, timestamp: new Date().toISOString() }));
  }
}

/**
 * Create a new logger instance with default options
 */
export function createLogger(options: LoggerOptions = {}): Logger {
  return new Logger(options);
}
