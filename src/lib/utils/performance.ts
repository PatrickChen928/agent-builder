/**
 * 性能优化工具集
 */

// ============================================
// 缓存工具
// ============================================

interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttl: number;
}

/**
 * 内存缓存类
 */
export class MemoryCache<T> {
  private cache = new Map<string, CacheEntry<T>>();
  private maxSize: number;

  constructor(maxSize: number = 100) {
    this.maxSize = maxSize;
  }

  set(key: string, value: T, ttlMs: number = 5 * 60 * 1000): void {
    // 如果缓存已满，删除最旧的条目
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl: ttlMs,
    });
  }

  get(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // 检查是否过期
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

// ============================================
// 执行结果缓存
// ============================================

interface ExecutionCacheKey {
  toolId: string;
  inputHash: string;
}

interface ExecutionCacheValue {
  result: unknown;
  timestamp: number;
}

/**
 * 执行结果缓存
 * 用于缓存工具调用结果，避免重复执行
 */
export class ExecutionCache {
  private cache = new MemoryCache<ExecutionCacheValue>(500);

  private hashInput(input: unknown): string {
    return JSON.stringify(input)
      .split("")
      .reduce((a, b) => {
        a = (a << 5) - a + b.charCodeAt(0);
        return a & a;
      }, 0)
      .toString(36);
  }

  getCacheKey(toolId: string, input: unknown): string {
    return `${toolId}:${this.hashInput(input)}`;
  }

  get(toolId: string, input: unknown): unknown | null {
    const key = this.getCacheKey(toolId, input);
    const entry = this.cache.get(key);
    return entry?.result ?? null;
  }

  set(toolId: string, input: unknown, result: unknown, ttlMs: number = 60000): void {
    const key = this.getCacheKey(toolId, input);
    this.cache.set(
      key,
      { result, timestamp: Date.now() },
      ttlMs
    );
  }

  invalidate(toolId: string, input?: unknown): void {
    if (input) {
      const key = this.getCacheKey(toolId, input);
      this.cache.delete(key);
    }
    // 如果没有指定 input，清除该工具的所有缓存会比较复杂
    // 这里简化处理，只支持精确清除
  }

  clear(): void {
    this.cache.clear();
  }
}

// 全局执行缓存实例
export const executionCache = new ExecutionCache();

// ============================================
// 防抖和节流
// ============================================

/**
 * 防抖函数
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
      timeoutId = null;
    }, delay);
  };
}

/**
 * 节流函数
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}

// ============================================
// 并行执行优化
// ============================================

/**
 * 批量并行执行，限制并发数
 */
export async function parallelLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  const executing: Promise<void>[] = [];

  for (let i = 0; i < items.length; i++) {
    const p = Promise.resolve().then(() => fn(items[i], i)).then((result) => {
      results[i] = result;
    });

    executing.push(p);

    if (executing.length >= limit) {
      await Promise.race(executing);
      // 移除已完成的 promise
      const completed = executing.findIndex((p) =>
        // @ts-ignore
        p._settled
      );
      if (completed > -1) {
        executing.splice(completed, 1);
      }
    }
  }

  await Promise.all(executing);
  return results;
}

/**
 * 带超时的 Promise
 */
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage: string = "Operation timed out"
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(errorMessage)), timeoutMs)
    ),
  ]);
}

/**
 * 重试机制
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    delay?: number;
    backoff?: number;
    shouldRetry?: (error: Error) => boolean;
  } = {}
): Promise<T> {
  const {
    maxRetries = 3,
    delay = 1000,
    backoff = 2,
    shouldRetry = () => true,
  } = options;

  let lastError: Error;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxRetries && shouldRetry(lastError)) {
        const waitTime = delay * Math.pow(backoff, attempt);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  throw lastError!;
}

// ============================================
// 内存优化
// ============================================

/**
 * 对象池
 * 用于复用频繁创建的对象
 */
export class ObjectPool<T> {
  private pool: T[] = [];
  private create: () => T;
  private reset: (obj: T) => void;
  private maxSize: number;

  constructor(
    create: () => T,
    reset: (obj: T) => void,
    maxSize: number = 10
  ) {
    this.create = create;
    this.reset = reset;
    this.maxSize = maxSize;
  }

  acquire(): T {
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }
    return this.create();
  }

  release(obj: T): void {
    if (this.pool.length < this.maxSize) {
      this.reset(obj);
      this.pool.push(obj);
    }
  }

  clear(): void {
    this.pool = [];
  }
}

// ============================================
// 性能监控
// ============================================

interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

/**
 * 性能监控器
 */
export class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private maxMetrics: number;

  constructor(maxMetrics: number = 1000) {
    this.maxMetrics = maxMetrics;
  }

  /**
   * 记录操作耗时
   */
  measure<T>(name: string, fn: () => T, metadata?: Record<string, unknown>): T {
    const start = performance.now();
    const result = fn();
    const duration = performance.now() - start;

    this.addMetric({ name, duration, timestamp: Date.now(), metadata });

    return result;
  }

  /**
   * 异步操作计时
   */
  async measureAsync<T>(
    name: string,
    fn: () => Promise<T>,
    metadata?: Record<string, unknown>
  ): Promise<T> {
    const start = performance.now();
    const result = await fn();
    const duration = performance.now() - start;

    this.addMetric({ name, duration, timestamp: Date.now(), metadata });

    return result;
  }

  private addMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
    if (this.metrics.length > this.maxMetrics) {
      this.metrics.shift();
    }
  }

  /**
   * 获取统计信息
   */
  getStats(name?: string): {
    count: number;
    avgDuration: number;
    minDuration: number;
    maxDuration: number;
    p95Duration: number;
  } {
    const filtered = name
      ? this.metrics.filter((m) => m.name === name)
      : this.metrics;

    if (filtered.length === 0) {
      return {
        count: 0,
        avgDuration: 0,
        minDuration: 0,
        maxDuration: 0,
        p95Duration: 0,
      };
    }

    const durations = filtered.map((m) => m.duration).sort((a, b) => a - b);
    const sum = durations.reduce((a, b) => a + b, 0);

    return {
      count: durations.length,
      avgDuration: sum / durations.length,
      minDuration: durations[0],
      maxDuration: durations[durations.length - 1],
      p95Duration: durations[Math.floor(durations.length * 0.95)],
    };
  }

  /**
   * 获取所有指标
   */
  getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  /**
   * 清除指标
   */
  clear(): void {
    this.metrics = [];
  }
}

// 全局性能监控器
export const performanceMonitor = new PerformanceMonitor();
