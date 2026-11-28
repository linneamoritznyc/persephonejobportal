/** Pushes an application's email into Gmail Drafts with the CV and cover letter PDFs attached. */
import { saveDraft, draftsConfigured } from "../mail/imapDraft";
import { renderLetter } from "../pdf";
import { refreshStartDate } from "../availability";
import { assertNoBannedTerms } from "../guard";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function cvPdf(sb: SupabaseClient, code: string): Promise<Buffer | null> {
  const { data } = await sb.storage.from("cv").download(`branches/${code}.pdf`);
  return data ? Buffer.from(await data.arrayBuffer()) : null;
}

/** Where this employer takes applications: an email address (ad field or found in the text) and/or a web form. */
export function howToApply(job: { raw?: any; url?: string | null; description?: string | null; full_description?: string | null }) {
  const text = `${job.full_description ?? ""} ${job.description ?? ""}`;
  const found = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []).find((e) => !/linnea|noreply|no-reply|example/i.test(e)) ?? null;
  const email: string | null = job.raw?.apply_email || found;
  const url: string | null = job.raw?.apply_url || job.url || null;
  return { email, url, by: email ? ("email" as const) : ("form" as const) };
}

/** The cover letter for an application as a PDF, same layout as the Gmail attachment. */
export async function letterPdfFor(sb: SupabaseClient, applicationId: string) {
  const { data: app } = await sb.from("ps_applications").select("id,cv_version,ps_jobs(title,company_name,mode)").eq("id", applicationId).single();
  const { data: letter } = await sb.from("ps_drafts").select("body").eq("application_id", applicationId).eq("kind", "cover_letter").maybeSingle();
  if (!app || !letter) return null;
  const job: any = (app as any).ps_jobs;
  assertNoBannedTerms(letter.body);
  const sv = job.mode === "local";
  const pdf = await renderLetter({
    name: "Linnea Moritz",
    contact: sv ? "Vetlanda  |  linneamoritzcv@gmail.com" : "Vetlanda, Sweden  |  linneamoritzcv@gmail.com  |  linkedin.com/in/linneamoritz  |  github.com/linneamoritznyc",
    date: new Date().toLocaleDateString(sv ? "sv-SE" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" }),
    company: job.company_name,
    role: job.title,
    body: refreshStartDate(letter.body),
  });
  return { pdf: Buffer.from(pdf), filename: sv ? `Linnea Moritz - Personligt brev - ${job.company_name}.pdf` : `Linnea Moritz - Cover letter - ${job.company_name}.pdf`, cv: app.cv_version ?? "1S" };
}

export async function pushApplicationDraft(sb: SupabaseClient, applicationId: string, opts: { dryRun?: boolean } = {}) {
  if (!draftsConfigured()) return { ok: false as const, reason: "Add GMAIL_DRAFTS_APP_PASSWORD in Vercel to turn on drafts" };
  const { data: app } = await sb.from("ps_applications").select("id,job_id,cv_version,ps_jobs(title,company_name,raw,mode,url,description,full_description)").eq("id", applicationId).single();
  const { data: drafts } = await sb.from("ps_drafts").select("*").eq("application_id", applicationId);
  const email = drafts?.find((d: any) => d.kind === "email");
  const letter = drafts?.find((d: any) => d.kind === "cover_letter");
  if (!app || !email || !letter) return { ok: false as const, reason: "Write the drafts first" };
  const job: any = (app as any).ps_jobs;
  for (const t of [email.body, letter.body, email.subject ?? ""]) assertNoBannedTerms(t);
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" });
  const letterPdf = await renderLetter({
    name: "Linnea Moritz",
    contact: job.mode === "local" ? "Vetlanda  |  linneamoritzcv@gmail.com" : "Vetlanda, Sweden  |  linneamoritzcv@gmail.com  |  linkedin.com/in/linneamoritz  |  github.com/linneamoritznyc",
    date: job.mode === "local" ? new Date().toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" }) : date,
    company: job.company_name,
    role: job.title,
    body: refreshStartDate(letter.body),
  });
  const cv = await cvPdf(sb, app.cv_version ?? "1S");
  const sv = job.mode === "local";
  const attachments: { filename: string; content: Buffer }[] = [{ filename: sv ? `Linnea Moritz - Personligt brev - ${job.company_name}.pdf` : `Linnea Moritz - Cover letter - ${job.company_name}.pdf`, content: Buffer.from(letterPdf) }];
  if (cv) attachments.push({ filename: `Linnea Moritz - CV.pdf`, content: cv });
  const res = await saveDraft({ to: howToApply(job).email, subject: email.subject ?? `${job.title} - Linnea Moritz`, text: refreshStartDate(email.body), attachments, dryRun: opts.dryRun });
  await sb.from("ps_drafts").update({ gmail_draft_uid: `${res.mailbox}:${res.uid}`, gmail_drafted_at: new Date().toISOString(), label: res.mailbox }).eq("id", email.id);
  await sb.from("ps_events").insert({ kind: opts.dryRun ? "gmail_test_draft" : "gmail_draft", job_id: app.job_id, application_id: app.id, detail: res });
  return { ok: true as const, ...res };
}

/** A plain-text draft with no attachments (morning brief, LinkedIn post, prep docs). */
export async function pushNote(subject: string, text: string, dryRun?: boolean) {
  assertNoBannedTerms(`${subject}\n${text}`);
  if (!draftsConfigured()) return { ok: false as const, reason: "no app password" };
  const res = await saveDraft({ subject, text, dryRun });
  return { ok: true as const, ...res };
}
