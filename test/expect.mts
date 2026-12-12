// Minimal expect() for the domain tests that were written for vitest.
import assert from "node:assert/strict";

export interface ExpectChain<T> {
  toBe: (expected: unknown) => void;
  toEqual: (expected: unknown) => void;
  toBeDefined: () => void;
  toBeUndefined: () => void;
  toBeTruthy: () => void;
  toBeGreaterThanOrEqual: (n: number) => void;
  toBeLessThanOrEqual: (n: number) => void;
}

export function expect<T>(actual: T): ExpectChain<T> {
  return {
    toBe: (expected) => assert.strictEqual(actual, expected),
    toEqual: (expected) => assert.deepStrictEqual(actual, expected),
    toBeDefined: () => assert.notStrictEqual(actual, undefined),
    toBeUndefined: () => assert.strictEqual(actual, undefined),
    toBeTruthy: () => assert.ok(actual),
    toBeGreaterThanOrEqual: (n) => {
      assert.equal(typeof actual, "number");
      assert.ok((actual as number) >= n, `${String(actual)} >= ${n}`);
    },
    toBeLessThanOrEqual: (n) => {
      assert.equal(typeof actual, "number");
      assert.ok((actual as number) <= n, `${String(actual)} <= ${n}`);
    },
  };
}
