import { describe, it, expect } from 'vitest';
import { pipe } from '../../../src/utils/pipe.js';

describe('Pipe Utility', () => {
  it('should compose functions left-to-right', () => {
    const addTwo = (x: number) => x + 2;
    const multiplyThree = (x: number) => x * 3;
    const subtractOne = (x: number) => x - 1;
    
    const composed = pipe(addTwo, multiplyThree, subtractOne);
    const result = composed(5);
    
    // (5 + 2) * 3 - 1 = 7 * 3 - 1 = 21 - 1 = 20
    expect(result).toBe(20);
  });

  it('should work with single function', () => {
    const double = (x: number) => x * 2;
    const composed = pipe(double);
    const result = composed(5);
    
    expect(result).toBe(10);
  });


  it('should work with string transformations', () => {
    const toUpperCase = (s: string) => s.toUpperCase();
    const addExclamation = (s: string) => s + '!';
    const addPrefix = (s: string) => 'Hello ' + s;
    
    const composed = pipe(toUpperCase, addExclamation, addPrefix);
    const result = composed('world');
    
    // 'world' -> 'WORLD' -> 'WORLD!' -> 'Hello WORLD!'
    expect(result).toBe('Hello WORLD!');
  });

  it('should work with object transformations', () => {
    interface User {
      name: string;
      age: number;
    }
    
    const addId = (user: User) => ({ ...user, id: 1 });
    const addEmail = (user: User & { id: number }) => ({ ...user, email: 'test@example.com' });
    
    const composed = pipe(addId, addEmail);
    const result = composed({ name: 'John', age: 30 });
    
    expect(result).toEqual({
      name: 'John',
      age: 30,
      id: 1,
      email: 'test@example.com'
    });
  });

  it('should maintain type safety with heterogeneous functions', () => {
    const addOne = (x: number) => x + 1;
    const toString = (x: number) => x.toString();
    const addSuffix = (s: string) => s + '!';
    
    const composed = pipe(addOne, toString, addSuffix);
    const result = composed(5);
    
    expect(typeof result).toBe('string');
    expect(result).toBe('6!');
  });

  it('should handle complex heterogeneous transformations', () => {
    const parseNumber = (s: string) => parseInt(s, 10);
    const double = (x: number) => x * 2;
    const toString = (x: number) => x.toString();
    const addPrefix = (s: string) => `Result: ${s}`;
    const toUpperCase = (s: string) => s.toUpperCase();
    
    const composed = pipe(parseNumber, double, toString, addPrefix, toUpperCase);
    const result = composed('5');
    
    expect(typeof result).toBe('string');
    expect(result).toBe('RESULT: 10');
  });

  it('should provide full type safety for the specified example', () => {
    const parseNumber = (s: string) => parseInt(s, 10);
    const double = (x: number) => x * 2;
    const toString = (x: number) => x.toString();
    const addPrefix = (s: string) => `Result: ${s}`;
    const toUpperCase = (s: string) => s.toUpperCase();

    const composed = pipe(parseNumber, double, toString, addPrefix, toUpperCase);
    const result = composed('5'); // should infer type: string
    
    expect(typeof result).toBe('string');
    expect(result).toBe('RESULT: 10');
  });

  it('should work with object transformations and type changes', () => {
    interface User {
      name: string;
      age: number;
    }
    
    interface UserWithId {
      id: number;
      name: string;
      age: number;
    }
    
    interface UserWithEmail {
      id: number;
      name: string;
      age: number;
      email: string;
    }
    
    const addId = (user: User): UserWithId => ({ ...user, id: 1 });
    const addEmail = (user: UserWithId): UserWithEmail => ({ ...user, email: 'test@example.com' });
    const formatName = (user: UserWithEmail): string => `${user.name} (${user.email})`;
    
    const composed = pipe(addId, addEmail, formatName);
    const result = composed({ name: 'John', age: 30 });
    
    expect(typeof result).toBe('string');
    expect(result).toBe('John (test@example.com)');
  });

  it('should demonstrate type safety with single function', () => {
    const double = (x: number) => x * 2;
    const composed = pipe(double);
    const result = composed(5);
    
    expect(typeof result).toBe('number');
    expect(result).toBe(10);
  });

  it('should demonstrate type safety with two functions', () => {
    const toString = (x: number) => x.toString();
    const addSuffix = (s: string) => s + '!';
    const composed = pipe(toString, addSuffix);
    const result = composed(42);
    
    expect(typeof result).toBe('string');
    expect(result).toBe('42!');
  });

  it('should demonstrate chain validation with compatible functions', () => {
    const parseNumber = (s: string) => parseInt(s, 10);
    const double = (x: number) => x * 2;
    const toString = (x: number) => x.toString();
    
    // This should work because each function's output matches the next function's input
    const composed = pipe(parseNumber, double, toString);
    const result = composed('5');
    
    expect(typeof result).toBe('string');
    expect(result).toBe('10');
  });
});
