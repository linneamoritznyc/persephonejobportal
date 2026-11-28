import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";
import { letterPdfFor } from "@/lib/agent/draft";
import { db } from "@/lib/supabase/admin";

/** The cover letter PDF for one application, for uploading to an employer's form. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(req);
  if (!auth.ok) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const { id } = await params;
  const r = await letterPdfFor(db(), id);
  if (!r) return NextResponse.json({ error: "Write the letter first" }, { status: 404 });
  return new NextResponse(new Uint8Array(r.pdf), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${encodeURIComponent(r.filename)}"` } });
}
