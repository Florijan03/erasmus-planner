import Link from "next/link";
import { Orange } from "@/components/Orange";
import { dictionary } from "@/i18n/dictionary";

// A screen that isn't there, or no longer is (a Cost in the Bin, a Trip one
// is no longer on): said plainly, with the way back to the plan. In Croatian,
// as it can't know the Student here without waiting for their sign-in.
export default function NotFound() {
  const t = dictionary("hr").notFound;
  return (
    <main className="page not-found">
      <Orange size={96} dim />
      <h1 className="title">{t.title}</h1>
      <p className="hint">{t.text}</p>
      <p>
        <Link href="/" className="btn">
          {t.home}
        </Link>
      </p>
    </main>
  );
}
