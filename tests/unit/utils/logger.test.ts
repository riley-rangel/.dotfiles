import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Logger, createLogger } from '../../../src/utils/logger.js';

describe('Logger', () => {
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Human-readable mode', () => {
    it('should log success messages with green checkmark', () => {
      const logger = new Logger();
      logger.success('Tool installed successfully');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('✓ Tool installed successfully'));
    });

    it('should log error messages with red X', () => {
      const logger = new Logger();
      logger.error('Installation failed');
      
      expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('✗ Installation failed'));
    });

    it('should log warning messages with yellow warning symbol', () => {
      const logger = new Logger();
      logger.warning('Tool already installed');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('⚠ Tool already installed'));
    });

    it('should log info messages with blue info symbol', () => {
      const logger = new Logger();
      logger.info('Checking tool versions');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('ℹ Checking tool versions'));
    });

    it('should log verbose messages with gray text', () => {
      const logger = new Logger({ verbose: true });
      logger.verbose('Detailed debug information');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Detailed debug information'));
    });
  });

  describe('JSON mode', () => {
    it('should output structured JSON for success messages', () => {
      const logger = new Logger({ json: true });
      logger.success('Tool installed successfully');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('{"level":"success","message":"Tool installed successfully","timestamp":')
      );
    });

    it('should output structured JSON for error messages', () => {
      const logger = new Logger({ json: true });
      logger.error('Installation failed');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('{"level":"error","message":"Installation failed","timestamp":')
      );
    });

    it('should output structured JSON for warning messages', () => {
      const logger = new Logger({ json: true });
      logger.warning('Tool already installed');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('{"level":"warning","message":"Tool already installed","timestamp":')
      );
    });

    it('should output structured JSON for info messages', () => {
      const logger = new Logger({ json: true });
      logger.info('Checking tool versions');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('{"level":"info","message":"Checking tool versions","timestamp":')
      );
    });
  });

  describe('Quiet mode', () => {
    it('should suppress success messages in quiet mode', () => {
      const logger = new Logger({ quiet: true });
      logger.success('Tool installed successfully');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('should suppress warning messages in quiet mode', () => {
      const logger = new Logger({ quiet: true });
      logger.warning('Tool already installed');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('should suppress info messages in quiet mode', () => {
      const logger = new Logger({ quiet: true });
      logger.info('Checking tool versions');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('should still show error messages in quiet mode', () => {
      const logger = new Logger({ quiet: true });
      logger.error('Installation failed');
      
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should suppress verbose messages in quiet mode', () => {
      const logger = new Logger({ quiet: true, verbose: true });
      logger.verbose('Detailed debug information');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });
  });

  describe('Verbose mode', () => {
    it('should show verbose messages when verbose mode is enabled', () => {
      const logger = new Logger({ verbose: true });
      logger.verbose('Detailed debug information');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Detailed debug information'));
    });

    it('should suppress verbose messages when verbose mode is disabled', () => {
      const logger = new Logger({ verbose: false });
      logger.verbose('Detailed debug information');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });
  });

  describe('createLogger factory', () => {
    it('should create logger with default options', () => {
      const logger = createLogger();
      expect(logger).toBeInstanceOf(Logger);
    });

    it('should create logger with custom options', () => {
      const logger = createLogger({ json: true, verbose: true });
      logger.success('Test message');
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('{"level":"success","message":"Test message","timestamp":')
      );
    });
  });
});
