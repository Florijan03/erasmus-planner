import { dictionary } from "@/i18n/dictionary";
import { getCurrentStudent } from "@/lib/auth";
import type { Language } from "@/plan";
import { Orange } from "./Orange";

type What = "cost" | "trip" | "more";

// The right side on a computer before anything is chosen from the list.
export async function PanePick({ what }: { what: What }) {
  return <PanePickView what={what} lang={(await getCurrentStudent()).language} />;
}

export function PanePickView({ what, lang }: { what: What; lang: Language }) {
  return (
    <div className="pane-pick">
      <Orange size={56} dim />
      <p>{dictionary(lang).panes[what]}</p>
    </div>
  );
}
