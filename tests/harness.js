const registry = [];

export function test(name, fn) {
  registry.push({ name, fn });
}

export function assert(condition, message = 'Assertion failed') {
  if (!condition) {
    throw new Error(message);
  }
}

export function assertEqual(actual, expected, message = '') {
  if (actual !== expected) {
    const prefix = message ? `${message}: ` : '';
    throw new Error(`${prefix}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function assertClose(actual, expected, eps = 1e-4, message = '') {
  if (Math.abs(actual - expected) > eps) {
    const prefix = message ? `${message}: ` : '';
    throw new Error(`${prefix}expected ~${expected} (+/-${eps}), got ${actual}`);
  }
}

export async function runAllTests() {
  let passed = 0;
  let failed = 0;
  const failures = [];
  const passedNames = [];

  for (const entry of registry) {
    try {
      await entry.fn();
      passed++;
      passedNames.push(entry.name);
    } catch (err) {
      failed++;
      failures.push({
        name: entry.name,
        error: err instanceof Error ? (err.stack || err.message) : String(err)
      });
    }
  }

  return { passed, failed, total: registry.length, failures, passedNames };
}
