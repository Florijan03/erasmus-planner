"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { deleteCost } from "@/app/trosak/actions";
import { useI18n } from "@/i18n/I18n";
import { costDetails, describeRecurrence, formatDate, formatMoney, type StayPlan } from "@/plan";
import { CategoryIcon } from "./CategoryIcon";
import styles from "./CostSheet.module.css";

type Student = { id: string; name: string };
type Category = { id: string; name: string; kind: string };
const Open = createContext<(costId: string) => void>(() => {});

// Tapping a Cost anywhere first shows it in a sheet from the bottom, with
// its note; editing it is one tap further, on "Uredi".
export function CostSheetProvider({
  plan,
  viewerId,
  students,
  categories,
  editQuery = "",
  children,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  categories?: Category[]; // the Trip Categories on a Trip; else the plan's
  editQuery?: string; // added to the edit link, e.g. "?od=pregled"
  children: React.ReactNode;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  // Closed again when Next.js hides the page.
  useLayoutEffect(() => () => setOpenId(null), []);
  return (
    <Open.Provider value={setOpenId}>
      {children}
      {openId && (
        <Sheet
          key={openId}
          plan={plan}
          viewerId={viewerId}
          students={students}
          categories={categories ?? plan.categories ?? []}
          costId={openId}
          editQuery={editQuery}
          onClose={() => setOpenId(null)}
        />
      )}
    </Open.Provider>
  );
}

// A row that opens its Cost in the sheet.
export function CostButton({ costId, className, children }: { costId: string; className?: string; children: React.ReactNode }) {
  const open = useContext(Open);
  return (
    <button type="button" className={className} onClick={() => open(costId)}>
      {children}
    </button>
  );
}

// The small mark after a Cost's name in a list when it has a note.
export function NoteMark() {
  const { t } = useI18n();
  return (
    <span className={styles.noteMark} role="img" aria-label={t.costView.hasNote}>
      📝
    </span>
  );
}

function Sheet({
  plan,
  viewerId,
  students,
  categories,
  costId,
  editQuery,
  onClose,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  categories: Category[];
  costId: string;
  editQuery: string;
  onClose: () => void;
}) {
  const { lang, t } = useI18n();
  const v = t.costView;
  const router = useRouter();
  const [binning, startBinning] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; dy: number } | null>(null);
  const details = costDetails(plan, viewerId, costId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    sheet.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!details) return null;
  const { cost, trip, myAmount, months, total, whole, shares } = details;
  const money = (amount: number) => formatMoney(amount, lang);
  const nameOf = (id: string) => (id === viewerId ? t.you : (students.find((s) => s.id === id)?.name ?? t.otherStudent));
  const category = categories.find((c) => c.id === cost.categoryId);
  const tag = cost.sharing === "shared" ? v.shared : cost.sharing === "per-person" ? v.perPerson : v.personal;
  const monthly = cost.recurrence.kind === "monthly" && !trip;
  const split =
    cost.sharing === "shared"
      ? shares.map((s) => `${nameOf(s.studentId)} ${whole ? Math.round((s.amount / whole) * 100) : 0} %`).join(" · ")
      : cost.sharing === "per-person"
        ? `${v.each(money(cost.amount))} · ${shares.map((s) => nameOf(s.studentId)).join(", ")}`
        : null;

  function bin() {
    setError(null);
    startBinning(async () => {
      const result = await deleteCost(cost.id);
      if (result.error) setError(t.costForm.errors[result.error] ?? null);
      else {
        onClose();
        router.refresh();
      }
    });
  }

  // Pulled down by the handle or the title, the sheet closes.
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { startY: e.clientY, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !sheet.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.startY);
    sheet.current.style.transform = `translate(-50%, ${drag.current.dy}px)`;
  };
  const onPointerUp = () => {
    if (!drag.current || !sheet.current) return;
    if (drag.current.dy > 80) onClose();
    else sheet.current.style.transform = "";
    drag.current = null;
  };

  return (
    <>
      <button type="button" className={styles.backdrop} aria-label={v.close} tabIndex={-1} onClick={onClose} />
      <div ref={sheet} className={styles.sheet} role="dialog" aria-modal="true" aria-label={cost.name} tabIndex={-1}>
        <div
          className={styles.handle}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className={styles.grab} aria-hidden />
          <div className={styles.head}>
            <h2>{cost.name}</h2>
            <span className={styles.tag}>{tag}</span>
          </div>
          {category && (
            <span className={styles.category}>
              <span className={styles.icon} aria-hidden>
                <CategoryIcon name={category.name} builtIn={category.kind === "built-in"} />
              </span>
              {category.name}
            </span>
          )}
        </div>

        <div className={styles.amount}>
          <b className="num">{money(myAmount)}</b>
          <div className={styles.effect}>
            <span>{myAmount ? v.yourPart(monthly ? v.everyMonth : v.once) : v.notYours}</span>
            {monthly && months.length > 1 && <span>{v.timesMonths(months.length)}</span>}
            {months.length === 0 ? (
              <span className={styles.outside}>{v.outside}</span>
            ) : (
              monthly && months.length > 1 && <span className={styles.on}>{v.forStay(money(total))}</span>
            )}
          </div>
        </div>

        <dl className={styles.facts}>
          {split && (
            <div>
              <dt>{v.whole}</dt>
              <dd>
                <span className="num">{money(whole)}</span> · {split}
              </dd>
            </div>
          )}
          {trip ? (
            <div>
              <dt>{v.trip}</dt>
              <dd>
                {trip.name} · {formatDate(trip.startsOn, lang)} – {formatDate(trip.endsOn, lang)}
              </dd>
            </div>
          ) : (
            <div>
              <dt>{v.when}</dt>
              <dd>{describeRecurrence(cost.recurrence, lang)}</dd>
            </div>
          )}
        </dl>

        {cost.note && (
          <p className={styles.note}>
            <small>{v.note}</small>
            {cost.note}
          </p>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          {details.canEdit && (
            <Link href={`/trosak/${cost.id}${editQuery}`} className={styles.primary} onClick={onClose}>
              {v.edit}
            </Link>
          )}
          <Link href={`/trosak/novi?kopija=${cost.id}`} onClick={onClose}>
            {v.copy}
          </Link>
          {details.canBin && (
            <button type="button" className={styles.danger} onClick={bin} disabled={binning}>
              {binning ? v.binning : v.bin}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
