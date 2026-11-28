import "server-only";
import { cookies } from "next/headers";

export type Mode = "ai" | "local";
export const MODES: Record<Mode, { label: string; short: string; blurb: string }> = {
  ai: { label: "Tech & AI · Stockholm & US", short: "Tech & AI", blurb: "High-paying tech, AI and marketing roles in Stockholm, and remote US consulting and contract work." },
  local: { label: "Lokalt · Vetlanda med omnejd", short: "Lokalt", blurb: "Jobb på plats i Vetlanda med omnejd: vikarie i skolan, hemtjänst, industri och mer." },
};

export async function getMode(): Promise<Mode> {
  const c = (await cookies()).get("ps_mode")?.value;
  return c === "local" ? "local" : "ai";
}
