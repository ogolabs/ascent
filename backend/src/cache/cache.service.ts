import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Redis } from "@upstash/redis";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

@Injectable()
export class CacheService {
  private readonly redis: Redis | null;
  private readonly memory = new Map<string, MemoryEntry>();
  private readonly rateLimits = new Map<
    string,
    { count: number; resetAt: number }
  >();

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>("UPSTASH_REDIS_REST_URL")?.trim();
    const token = this.configService
      .get<string>("UPSTASH_REDIS_REST_TOKEN")
      ?.trim();

    this.redis = url && token ? new Redis({ url, token }) : null;
  }

  isRedisEnabled(): boolean {
    return this.redis !== null;
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (this.redis) {
      const value = await this.redis.get<T>(key);
      return value ?? null;
    }

    const entry = this.memory.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memory.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  async setJson<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (this.redis) {
      await this.redis.set(key, value, { ex: ttlSeconds });
      return;
    }

    this.memory.set(key, {
      value: JSON.stringify(value),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async delete(key: string): Promise<void> {
    if (this.redis) {
      await this.redis.del(key);
      return;
    }

    this.memory.delete(key);
  }

  async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    if (this.redis) {
      const count = await this.redis.incr(key);
      if (count === 1) {
        await this.redis.expire(key, windowSeconds);
      }
      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
      };
    }

    const now = Date.now();
    const existing = this.rateLimits.get(key);
    if (!existing || now > existing.resetAt) {
      this.rateLimits.set(key, {
        count: 1,
        resetAt: now + windowSeconds * 1000,
      });
      return { allowed: true, remaining: Math.max(0, limit - 1) };
    }

    existing.count += 1;
    return {
      allowed: existing.count <= limit,
      remaining: Math.max(0, limit - existing.count),
    };
  }
}
