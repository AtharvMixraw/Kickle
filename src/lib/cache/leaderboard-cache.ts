import type { LeagueTier } from "@/lib/league";

export interface CachedLeaderboardEntry {
  id: string; name: string; image: string | null; totalScore: number; gamesPlayed: number; rank: number; league: LeagueTier;
}

const cacheKey = "kickle:leaderboard:v1";

async function command<T>(...parts: string[]): Promise<T | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const response = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(parts), cache: "no-store" });
  if (!response.ok) throw new Error(`Upstash request failed: ${response.status}`);
  const payload = await response.json() as { result?: T };
  return payload.result ?? null;
}

export async function getLeaderboardCache(): Promise<CachedLeaderboardEntry[] | null> {
  const value = await command<string>("GET", cacheKey);
  return value ? JSON.parse(value) as CachedLeaderboardEntry[] : null;
}

export async function setLeaderboardCache(data: CachedLeaderboardEntry[]) {
  await command("SET", cacheKey, JSON.stringify(data), "EX", process.env.LEADERBOARD_CACHE_TTL_SECONDS ?? "30");
}

export async function invalidateLeaderboardCache() { await command("DEL", cacheKey); }
