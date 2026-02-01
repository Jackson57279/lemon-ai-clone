/**
 * Test utilities and helpers for Vitest
 */

/**
 * Creates a mock function with type safety
 */
export function createMockFn<T extends (...args: any[]) => any>(): jest.Mock<
  ReturnType<T>,
  Parameters<T>
> {
  return jest.fn() as any;
}

/**
 * Test data factory for creating test objects
 */
export class TestDataFactory {
  /**
   * Creates a test user object
   */
  static createUser(overrides?: Partial<TestUser>): TestUser {
    return {
      id: 'test-user-id',
      email: 'test@example.com',
      name: 'Test User',
      createdAt: new Date('2024-01-01'),
      ...overrides,
    };
  }

  /**
   * Creates a test API key object
   */
  static createApiKey(overrides?: Partial<TestApiKey>): TestApiKey {
    return {
      id: 'test-api-key-id',
      key: 'test-api-key',
      userId: 'test-user-id',
      createdAt: new Date('2024-01-01'),
      expiresAt: new Date('2025-01-01'),
      ...overrides,
    };
  }
}

/**
 * Test types
 */
export interface TestUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface TestApiKey {
  id: string;
  key: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}

/**
 * Waits for a condition to be true
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  options: { timeout?: number; interval?: number } = {}
): Promise<void> {
  const { timeout = 5000, interval = 100 } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error('Timeout waiting for condition');
}

/**
 * Creates a spy on console methods
 */
export function createConsoleSpy(method: 'log' | 'error' | 'warn' | 'info') {
  const originalMethod = console[method];
  const calls: any[][] = [];

  console[method] = (...args: any[]) => {
    calls.push(args);
  };

  return {
    calls,
    restore: () => {
      console[method] = originalMethod;
    },
  };
}
