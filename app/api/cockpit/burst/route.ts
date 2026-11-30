import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";
import { burst } from "@/lib/agent/burst";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

/** One burst round. Body: { want?: number (max 60), min?: number, dryRun?: boolean }. Drafts only, never sends. */
export async function POST(req: Request) {
  const auth = await authorize(req);
  if (!auth.ok) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    const r = await burst({ want: Number(body.want) || 30, min: body.min != null ? Number(body.min) : undefined, dryRun: !!body.dryRun });
    return NextResponse.json(r);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Burst failed" }, { status: 500 });
  }
}
