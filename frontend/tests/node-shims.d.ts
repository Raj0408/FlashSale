declare module 'node:assert/strict' {
  export function equal(actual: unknown, expected: unknown): void;
  export function ok(value: unknown): void;
}

declare module 'node:test' {
  export function test(name: string, callback: () => void): void;
}
