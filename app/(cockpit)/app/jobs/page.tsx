import JobDeck from "./JobDeck";
import { getMode } from "@/lib/mode";
import { loadDeck } from "@/lib/cockpit/deck";

export const metadata = { title: "Jobs" };

/** One job at a time, like Platsbanken.ai: Hoppa över, Spara or Skriv ansökan. */
export default async function Jobs({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const saved = view === "saved";
  const mode = await getMode();
  const { deck, skills } = await loadDeck(mode, saved);
  return <JobDeck jobs={deck} skills={skills} sv={mode === "local"} saved={saved} />;
}
