export function memoize<Args extends unknown[], Result>(
  func: (...args: Args) => Result,
) {
  let cache: { key: string; value: Result } | undefined;

  return (...args: Args): Result => {
    const key = serializeArgs(args);
    if (cache?.key === key) {
      return cache.value;
    }

    const value = func(...args);
    const entry = { key, value };
    cache = entry;

    if (value instanceof Promise) {
      value.catch(() => {
        // Keep a newer entry that replaced this one
        if (cache === entry) {
          cache = undefined;
        }
      });
    }

    return value;
  };
}

function serializeArgs(args: unknown[]) {
  return JSON.stringify(args, (_key, value) => serializeValue(value));
}

function serializeValue(value: unknown) {
  const isNonFiniteNumber =
    typeof value === 'number' && !Number.isFinite(value);

  // JSON.stringify drops these values or turns them into null, so use distinct markers
  if (value === undefined || isNonFiniteNumber) {
    return { __tsMemoizeType: String(value) };
  }

  return value;
}
