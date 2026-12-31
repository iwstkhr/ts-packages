import { afterEach, describe, expect, test, vi } from 'vitest';
import { memoize } from './memoize.js';

afterEach(() => {
  vi.clearAllMocks();
});

describe('memoize', () => {
  describe('with a synchronous function', () => {
    const add = vi.fn((a: number, b: number) => {
      return a + b;
    });

    test('calls the function on the first call', () => {
      const memoizedAdd = memoize(add);
      expect(memoizedAdd(1, 2)).toBe(3);
      expect(add).toHaveBeenCalledTimes(1);
    });

    test('returns the cached value for the same arguments', () => {
      const memoizedAdd = memoize(add);
      expect(memoizedAdd(1, 2)).toBe(3);
      expect(memoizedAdd(1, 2)).toBe(3);
      expect(add).toHaveBeenCalledTimes(1);
    });

    test('calls the function again when the arguments change', () => {
      const memoizedAdd = memoize(add);
      expect(memoizedAdd(1, 2)).toBe(3);
      expect(memoizedAdd(3, 4)).toBe(7);
      expect(add).toHaveBeenCalledTimes(2);
    });
  });

  describe('with a promise-returning function', () => {
    const add = vi.fn(async (a: number, b: number) => {
      return a + b;
    });

    test('calls the function on the first call', async () => {
      const memoizedAdd = memoize(add);
      expect(await memoizedAdd(1, 2)).toBe(3);
      expect(add).toHaveBeenCalledTimes(1);
    });

    test('returns the cached value for the same arguments', async () => {
      const memoizedAdd = memoize(add);
      expect(await memoizedAdd(1, 2)).toBe(3);
      expect(await memoizedAdd(1, 2)).toBe(3);
      expect(add).toHaveBeenCalledTimes(1);
    });

    test('calls the function again when the arguments change', async () => {
      const memoizedAdd = memoize(add);
      expect(await memoizedAdd(1, 2)).toBe(3);
      expect(await memoizedAdd(3, 4)).toBe(7);
      expect(add).toHaveBeenCalledTimes(2);
    });

    test('does not keep a rejected promise in the cache', async () => {
      const fn = vi
        .fn(async (_value: number) => 'ok')
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValueOnce('ok');
      const memoized = memoize(fn);

      await expect(memoized(1)).rejects.toThrow('fail');
      await expect(memoized(1)).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    test('reuses an in-flight promise for the same arguments', async () => {
      let resolvePromise: ((value: string) => void) | undefined;
      const fn = vi.fn(
        (_key: string) =>
          new Promise<string>((resolve) => {
            resolvePromise = resolve;
          }),
      );
      const memoized = memoize(fn);

      const first = memoized('a');
      const second = memoized('a');

      expect(second).toBe(first);
      expect(fn).toHaveBeenCalledTimes(1);

      resolvePromise?.('ok');
      await expect(first).resolves.toBe('ok');
    });

    test('does not clear a newer cache entry when an older promise rejects', async () => {
      const fn = vi
        .fn(async (_value: number) => 'ok')
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValueOnce('ok');
      const memoized = memoize(fn);

      const first = memoized(1);
      const second = memoized(2);

      await expect(first).rejects.toThrow('fail');
      await expect(second).resolves.toBe('ok');
      await expect(memoized(2)).resolves.toBe('ok');
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe('with a function that takes no arguments', () => {
    const add = vi.fn(() => {
      return 1 + 2;
    });

    test('calls the function on the first call', () => {
      const memoizedAdd = memoize(add);
      expect(memoizedAdd()).toBe(3);
      expect(add).toHaveBeenCalledTimes(1);
    });

    test('returns the cached value on the second call', () => {
      const memoizedAdd = memoize(add);
      expect(memoizedAdd()).toBe(3);
      expect(memoizedAdd()).toBe(3);
      expect(add).toHaveBeenCalledTimes(1);
    });
  });

  describe('with arguments that JSON does not distinguish', () => {
    test('does not treat undefined and null as the same arguments', () => {
      const fn = vi.fn((value: unknown) => value);
      const memoized = memoize(fn);

      expect(memoized(undefined)).toBeUndefined();
      expect(memoized(null)).toBeNull();
      expect(fn).toHaveBeenCalledTimes(2);
    });

    test('does not treat NaN and null as the same arguments', () => {
      const fn = vi.fn((value: unknown) => value);
      const memoized = memoize(fn);

      expect(Number.isNaN(memoized(Number.NaN))).toBe(true);
      expect(memoized(null)).toBeNull();
      expect(fn).toHaveBeenCalledTimes(2);
    });

    test('does not treat Infinity and null as the same arguments', () => {
      const fn = vi.fn((value: unknown) => value);
      const memoized = memoize(fn);

      expect(memoized(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
      expect(memoized(null)).toBeNull();
      expect(fn).toHaveBeenCalledTimes(2);
    });

    test('caches repeated undefined arguments', () => {
      const fn = vi.fn((value: unknown) => value);
      const memoized = memoize(fn);

      memoized(undefined);
      memoized(undefined);

      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
