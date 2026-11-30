import "server-only";
import { cookies } from "next/headers";

export type Mode = "ai" | "local";
export const MODES: Record<Mode, { label: string; short: string; blurb: string }> = {
  ai: { label: "Tech & AI · Sweden, Copenhagen, Oslo", short: "Tech & AI", blurb: "Well-paid in-office AI, Trust & Safety, product, content and video roles in Sweden outside Stockholm, plus Copenhagen and Oslo." },
  local: { label: "Lokalt · Vetlanda med omnejd", short: "Lokalt", blurb: "Jobb på plats i Vetlanda med omnejd: vikarie i skolan, hemtjänst, industri och mer." },
};

export async function getMode(): Promise<Mode> {
  const c = (await cookies()).get("ps_mode")?.value;
  return c === "local" ? "local" : "ai";
}
