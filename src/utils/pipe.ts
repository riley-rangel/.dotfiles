/**
 * Functional Composition Utility
 * 
 * Provides pipe-based function composition for building command registrations.
 * This utility enables functional programming patterns for CLI command composition.
 * 
 * Uses variadic tuple types for unlimited function composition with full type safety.
 * Validates that each function's return type matches the next function's parameter type.
 * 
 * @module utils/pipe
 */

/**
 * Type helper to ensure function chain compatibility
 * Each function's return type must match the next function's parameter type
 */
type ValidatePipeChain<T extends readonly any[]> = 
  T extends readonly [infer A, infer B, ...infer Rest]
    ? A extends (...args: any[]) => infer AReturn
      ? B extends (arg: infer BParam) => any
        ? AReturn extends BParam
          ? [A, ...ValidatePipeChain<readonly [B, ...Rest]>]
          : never
        : never
      : never
    : T extends readonly [infer A]
    ? [A]
    : readonly [];

/**
 * Type helper to extract the return type of the last function in a tuple
 */
type LastReturnType<T extends readonly any[]> = 
  T extends readonly [...any[], (...args: any[]) => infer R] ? R : never;

/**
 * Compose functions left-to-right (pipe pattern) with full type safety
 * Each function receives the output of the previous function
 * 
 * @example
 * const addTwo = (x: number) => x + 2;
 * const multiplyThree = (x: number) => x * 3;
 * const result = pipe(addTwo, multiplyThree)(5); // (5 + 2) * 3 = 21
 * 
 * @example
 * const parseNumber = (s: string) => parseInt(s, 10);
 * const double = (x: number) => x * 2;
 * const toString = (x: number) => x.toString();
 * const addPrefix = (s: string) => `Result: ${s}`;
 * const toUpperCase = (s: string) => s.toUpperCase();
 * const result = pipe(parseNumber, double, toString, addPrefix, toUpperCase)('5'); // "RESULT: 10"
 * 
 * @example
 * // This would cause a TypeScript error:
 * // const isFive = (x: number) => x === 5;  // returns boolean
 * // const isTen = (x: number) => x === 10;  // expects number
 * // const broken = pipe(isFive, isTen); // ERROR: boolean is not assignable to number
 * 
 * @param fns - Functions to compose in left-to-right order
 * @returns A composed function that applies all functions in sequence
 */
export function pipe<
  Fns extends readonly [
    (arg: any) => any,
    ...Array<(arg: any) => any>
  ]
>(
  ...fns: Fns & ValidatePipeChain<Fns>
): (arg: Parameters<Fns[0]>[0]) => LastReturnType<Fns> {
  return (input) => fns.reduce((acc, fn) => fn(acc), input) as LastReturnType<Fns>;
}