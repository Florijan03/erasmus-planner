"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { deleteCost, restoreCost } from "@/app/(costs)/trosak/actions";
import { useI18n } from "@/i18n/I18n";
import {
  costDetails,
  describeRecurrence,
  formatMoney,
  linkHost,
  liveTrips,
  tripView,
  type CostDetails,
  type StayPlan,
  formatTripDates,
  isDated,
  isPaid,
  monthToTick,
  monthName,
  monthShortName,
  tripNights,
  type MonthKey,
} from "@/plan";
import { CategoryIcon } from "./CategoryIcon";
import { BinIcon, ChevronUpIcon, CopyIcon, ExternalIcon, LinkIcon, NoteIcon, PencilIcon } from "./Icons";
import { PaidTick, usePaidPlan, useTick } from "./Payments";
import { tripColours } from "./tripColor";
import { useDragToClose, useSheetTouch } from "./useDragToClose";
import styles from "./CostSheet.module.css";
import { showToast } from "./Toast";

type Student = { id: string; name: string };
type Category = { id: string; name: string; kind: string };
type Opened = { kind: "cost" | "trip"; id: string; month?: MonthKey } | null; // a Cost opened from a month knows it
const Open = createContext<(opened: Opened) => void>(() => {});

// Tapping a Cost or a Trip first shows it in a sheet from the bottom. Pulled
// down the sheet closes; pulled up it opens the Cost's or the Trip's screen.
export function CostSheetProvider({
  plan,
  viewerId,
  students,
  categories,
  query = "",
  openBeside = false,
  children,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  categories?: Category[]; // the Trip Categories on a Trip; else the plan's
  query?: string; // added to a Cost's links, e.g. "?od=pregled"
  openBeside?: boolean; // on a computer, open the Cost's or Trip's screen beside the list instead (see Panes)
  children: React.ReactNode;
}) {
  const router = useRouter();
  plan = usePaidPlan(plan);
  const [opened, setOpened] = useState<Opened>(null);
  const open = (next: Opened) => {
    if (next && openBeside && window.matchMedia("(min-width: 1024px)").matches) {
      router.push(next.kind === "cost" ? `/trosak/${next.id}` : `/putovanje/${next.id}`);
    } else {
      setOpened(next);
    }
  };
  // Closed again when Next.js hides the page.
  useLayoutEffect(() => () => setOpened(null), []);
  const close = () => setOpened(null);
  return (
    <Open.Provider value={open}>
      {children}
      {opened?.kind === "cost" && (
        <CostSheet
          key={opened.id}
          plan={plan}
          viewerId={viewerId}
          students={students}
          categories={categories ?? plan.categories ?? []}
          costId={opened.id}
          month={opened.month}
          query={query}
          onClose={close}
        />
      )}
      {opened?.kind === "trip" && (
        <TripSheet key={opened.id} plan={plan} viewerId={viewerId} students={students} tripId={opened.id} onClose={close} />
      )}
    </Open.Provider>
  );
}

// A row that opens its Cost in the sheet.
export function CostButton({
  costId,
  month,
  className,
  children,
}: {
  costId: string;
  month?: MonthKey; // the month it was opened from, for its paid circle
  className?: string;
  children: React.ReactNode;
}) {
  const open = useContext(Open);
  const shown = useParams().id === costId; // open beside the list (see Panes)
  return (
    <button type="button" className={className} aria-current={shown || undefined} onClick={() => open({ kind: "cost", id: costId, month })}>
      {children}
    </button>
  );
}

// A row that opens its Trip in the sheet.
export function TripButton({
  tripId,
  className,
  style,
  children,
}: {
  tripId: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const open = useContext(Open);
  return (
    <button type="button" className={className} style={style} onClick={() => open({ kind: "trip", id: tripId })}>
      {children}
    </button>
  );
}

// A sheet from the bottom over the screen, which stays visible behind it.
// Pulled down it closes; with `onExpand`, pulled up it opens a full screen.
export function Sheet({
  label,
  hint,
  head,
  onClose,
  onExpand,
  side = false,
  children,
}: {
  label: string;
  hint?: string;
  head?: React.ReactNode;
  side?: boolean; // a long form: on a computer a panel down the right, the screen beside it
  onClose: () => void;
  onExpand?: () => void;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const sheet = useRef<HTMLDivElement>(null);
  const dragHandle = useDragToClose(onClose, onExpand);
  useSheetTouch(sheet, onClose, onExpand);
  // Closed by its ✕, Esc or beside it: it goes down (or out) first.
  const [closing, setClosing] = useState(false);
  const close = () => {
    if (closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onClose();
    setClosing(true);
    setTimeout(onClose, 190);
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    sheet.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        className={closing ? `${styles.backdrop} ${styles.backdropClosing}` : styles.backdrop}
        aria-label={label}
        tabIndex={-1}
        onClick={close}
      />
      <div
        ref={sheet}
        className={[styles.sheet, side ? styles.side : "", closing ? styles.closing : ""].join(" ")}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {/* On a computer there is nothing to pull: a ✕ top right closes it. */}
        <button type="button" className={`desk-only ${styles.closeX}`} aria-label={t.close} onClick={close}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        {/* Pulled by the handle or the title: down closes, up opens the screen. */}
        <div className={styles.handle} {...dragHandle}>
          <span className={styles.grab} aria-hidden />
          {/* Only on a phone, where the sheet is pulled up; a computer has none. */}
          {onExpand && hint && (
            <button type="button" className={`phone-only ${styles.pullHint}`} onClick={onExpand}>
              <span className={styles.pullText}>
                <ChevronUpIcon size={14} />
                {hint}
              </span>
            </button>
          )}
          {head}
        </div>
        {children}
      </div>
    </>
  );
}

// What a Cost means for me, on its sheet.
function CostFacts({
  details,
  students,
  categories,
  viewerId,
}: {
  details: CostDetails;
  students: Student[];
  categories: Category[];
  viewerId: string;
}) {
  const { lang, t } = useI18n();
  const v = t.costView;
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

  const myShare = whole ? Math.round((myAmount / whole) * 100) : 0;

  return (
    <>
      <div className={styles.head}>
        <h2>{cost.name}</h2>
        <span className={styles.category}>
          {category && <CategoryIcon name={category.name} builtIn={category.kind === "built-in"} />}
          {[category?.name, tag].filter(Boolean).join(" · ")}
        </span>
      </div>

      {/* My part each time it counts, and what that comes to for the stay. */}
      <div className={styles.figure}>
        <b className="num">{money(myAmount)}</b>
        <span className={styles.meta}>{myAmount ? v.yourPart(monthly ? v.everyMonth : v.once) : v.notYours}</span>
        {trip && !isDated(trip) ? (
          <span className={styles.calc}>
            {trip.name} · {t.trip.noDates}
          </span>
        ) : months.length === 0 ? (
          <span className={`${styles.calc} ${styles.outside}`}>{v.outside}</span>
        ) : monthly && months.length > 1 ? (
          <span className={styles.calc}>
            {v.timesMonths(months.length)} = <b className="num">{money(total)}</b> {v.forStayWord}
          </span>
        ) : trip ? (
          <span className={styles.calc}>
            {trip.name} · {formatTripDates(trip, lang)}
          </span>
        ) : (
          <span className={styles.calc}>{describeRecurrence(cost.recurrence, lang)}</span>
        )}
      </div>

      {split && (
        <div className={styles.whole}>
          <div className={styles.kv}>
            <span>
              {v.whole} <b className="num">{money(whole)}</b>
            </span>
            <span className={styles.splitText}>{split}</span>
          </div>
          {cost.sharing === "shared" && (
            <span className={styles.share} aria-hidden>
              <i style={{ width: `${myShare}%` }} />
            </span>
          )}
        </div>
      )}

    </>
  );
}

// The Cost's link and note, under whether it is paid.
function CostExtras({ details }: { details: CostDetails }) {
  const { t } = useI18n();
  const v = t.costView;
  const { cost } = details;
  return (
    <>
      {cost.url && <CostLink url={cost.url} label={v.link} />}
      {cost.note && (
        <p className={styles.note}>
          <NoteIcon className={styles.noteIcon} label={v.note} />
          <span>{cost.note}</span>
        </p>
      )}
    </>
  );
}

// The Cost's link as a row that opens the site, on the sheet and on the
// Cost's screen.
export function CostLink({ url, label, className }: { url: string; label: string; className?: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${styles.link} ${className ?? ""}`} aria-label={`${label}: ${linkHost(url)}`}>
      <LinkIcon className={styles.noteIcon} />
      <span>{linkHost(url)}</span>
      <ExternalIcon size={16} className={styles.linkOut} />
    </a>
  );
}

// Edit, Copy and To the bin, on the sheet and on the Cost's screen.
export function CostActions({
  details,
  editHref,
  onBinned,
}: {
  details: CostDetails;
  editHref?: string; // the Cost's screen has "Uredi" top right instead
  onBinned: (done: string) => void;
}) {
  const { t } = useI18n();
  const v = t.costView;
  const [binning, startBinning] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { cost } = details;

  const router = useRouter();
  function bin() {
    setError(null);
    startBinning(async () => {
      const result = await deleteCost(cost.id);
      if (result.error) setError(t.costForm.errors[result.error] ?? null);
      else if (result.done) {
        // Gone from the screen, so the note says where, with the way back.
        showToast({
          text: t.toast.binned(cost.name),
          action: {
            label: t.toast.undo,
            run: async () => {
              const back = await restoreCost(cost.id);
              router.refresh();
              showToast({ text: back.ok ? t.toast.restored(cost.name) : t.toast.restoreFailed });
            },
          },
        });
        onBinned(result.done);
      }
    });
  }

  return (
    <>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {/* One filled action (Uredi); Kopiraj and U koš as plain text. */}
      <div className={editHref && details.canEdit ? styles.actions : `${styles.actions} ${styles.centred}`}>
        {editHref && details.canEdit && (
          <Link href={editHref} className="btn">
            <PencilIcon />
            {v.edit}
          </Link>
        )}
        <Link href={`/trosak/novi?kopija=${cost.id}`} className="text-action">
          <CopyIcon />
          {v.copy}
        </Link>
        {details.canBin && (
          <button type="button" className={`text-action ${styles.danger}`} onClick={bin} disabled={binning}>
            <BinIcon />
            {binning ? v.binning : v.bin}
          </button>
        )}
      </div>
    </>
  );
}

// Whether my part of the Cost is paid. A Monthly Cost of several months: one
// row of its months to tick, the month it was opened from (from the list of
// Costs, this month) outlined, and the months gone by ticked in one go. Any
// other Cost: the one circle, as in the month.
export function PaidRow({ details, month, plan }: { details: CostDetails; month?: MonthKey; plan: StayPlan }) {
  const { lang, t } = useI18n();
  const p = t.paid;
  const tick = useTick();
  const { cost, myAmount, months } = details;
  const monthly = cost.recurrence.kind === "monthly" && !cost.tripId;
  // Today on this device, wherever the stay is.
  const today = new Intl.DateTimeFormat("en-CA").format(new Date());
  const at = monthly ? (month ?? monthToTick(months, today)) : months[0];
  if (!myAmount || !at) return null;
  const paid = isPaid(plan, cost, at); // the provider's plan, with what is paid right now
  const name = cost.name;
  const due = months.filter((m) => m <= today.slice(0, 7) && !isPaid(plan, cost, m));
  if (monthly && tick && months.length > 1) {
    const done = months.filter((m) => isPaid(plan, cost, m)).length;
    return (
      <div className={styles.monthTicks}>
        <p className={styles.paidHead}>
          <b>{p.sheetOnce}</b>
          <span>
            {p.paidCount(done, months.length)}
            {due.length > 1 && (
              <>
                {" · "}
                <button type="button" className="text-action" onClick={() => due.forEach((m) => tick(cost, m, name))}>
                  {p.tickSoFar(due.length)}
                </button>
              </>
            )}
          </span>
        </p>
        <div role="group" aria-label={p.everyMonth} style={{ "--months": Math.min(months.length, 6) } as React.CSSProperties}>
          {months.map((m) => {
            const on = isPaid(plan, cost, m);
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                aria-label={on ? p.unmark(`${name}, ${monthName(m, lang)}`) : p.mark(`${name}, ${monthName(m, lang)}`)}
                className={m === at ? styles.nowMonth : undefined}
                onClick={() => tick(cost, m, name)}
              >
                {monthShortName(m, lang)}
                {on && <span aria-hidden> ✓</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <>
      <div className={paid ? `${styles.paidRow} ${styles.paidOn}` : styles.paidRow}>
        <PaidTick cost={cost} month={at} name={cost.name} plan={plan} />
        <div>
          <b>{monthly ? p.sheetMonth(monthName(at, lang)) : p.sheetOnce}</b>
          <small>{paid ? p.sheetUntick : p.sheetTick}</small>
        </div>
      </div>
    </>
  );
}

function CostSheet({
  plan,
  viewerId,
  students,
  categories,
  costId,
  month,
  query,
  onClose,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  categories: Category[];
  costId: string;
  month?: MonthKey;
  query: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const details = costDetails(plan, viewerId, costId);
  if (!details) return null;
  return (
    <Sheet
      label={details.cost.name}
      hint={t.costView.pullUp}
      head={null}
      onClose={onClose}
      onExpand={() => router.push(`/trosak/${costId}${query}`)}
    >
      <CostFacts details={details} students={students} categories={categories} viewerId={viewerId} />
      <PaidRow details={details} month={month} plan={plan} />
      <CostExtras details={details} />
      <CostActions
        details={details}
        editHref={`/trosak/${costId}/uredi${query}`}
        onBinned={() => {
          onClose();
          router.refresh();
        }}
      />
    </Sheet>
  );
}

// A Trip at a glance: when, who goes, my part and the whole Trip, its
// biggest Costs, and the way to the Trip's screen.
function TripSheet({
  plan,
  viewerId,
  students,
  tripId,
  onClose,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  tripId: string;
  onClose: () => void;
}) {
  const { lang, t } = useI18n();
  const v = t.costView;
  const router = useRouter();
  const trips = liveTrips(plan);
  if (!trips.some((trip) => trip.id === tripId)) return null;
  const view = tripView(plan, viewerId, tripId);
  const { trip } = view;
  const shared = trip.participantIds.length > 1;
  const nameOf = (id: string) => (id === viewerId ? t.you : (students.find((s) => s.id === id)?.name ?? t.otherStudent));
  // Biggest for me first; someone else's own Costs (nothing of mine) last.
  const lines = view.categories
    .flatMap((c) => c.costs)
    .sort((a, b) => b.myAmount - a.myAmount || b.cost.amount - a.cost.amount);
  const shown = lines.slice(0, 3);
  const whoPays = (cost: (typeof lines)[number]["cost"]) =>
    cost.sharing === "shared"
      ? t.trip.tagShared
      : cost.sharing === "per-person"
        ? t.trip.tagPerPerson
        : cost.createdBy === viewerId
          ? t.trip.tagMine
          : nameOf(cost.createdBy);

  return (
    <Sheet
      label={trip.name}
      hint={v.pullUpTrip}
      head={
        <div className={styles.tripHead} style={tripColours(trips).get(trip.id)}>
          <h2>
            <i className={styles.tileMark} aria-hidden />
            {trip.name}
          </h2>
          <span className={styles.avatars} aria-label={trip.participantIds.map(nameOf).join(", ")}>
            {trip.participantIds.map((id) => (
              <span key={id} className={id === viewerId ? styles.me : undefined}>
                {(students.find((s) => s.id === id)?.name ?? nameOf(id))[0]?.toUpperCase()}
              </span>
            ))}
          </span>
          <small>
            {isDated(trip) ? `${formatTripDates(trip, lang)} · ${t.dates.nights(tripNights(trip)!)}` : t.trip.noDatesTitle}
          </small>
        </div>
      }
      onClose={onClose}
      onExpand={() => router.push(`/putovanje/${tripId}`)}
    >
      {/* My part on the left, the whole Trip on the right. */}
      <div className={styles.two}>
        <div>
          <b className="num">{formatMoney(view.myTotal, lang)}</b>
          <span className={styles.meta}>{shared ? t.trip.yourPart : t.trip.tripTotal}</span>
        </div>
        {shared && (
          <div className={styles.right}>
            <b className="num">{formatMoney(view.total, lang)}</b>
            <span className={styles.meta}>{t.trip.wholeTripShort}</span>
          </div>
        )}
      </div>

      {lines.length === 0 ? (
        <p className={styles.empty}>{v.noTripCosts}</p>
      ) : (
        <ul className={styles.tripCosts}>
          {shown.map((line) => (
            <li key={line.cost.id}>
              <span>
                {line.cost.name}
                <small>{whoPays(line.cost)}</small>
              </span>
              {/* My part, as in "tvoj dio" above; someone else's own Cost in grey. */}
              <b className={line.myAmount ? "num" : `num ${styles.notMine}`}>
                {formatMoney(line.myAmount || line.cost.amount, lang)}
              </b>
            </li>
          ))}
          {lines.length > shown.length && <li className={styles.more}>{v.moreCosts(lines.length - shown.length)}</li>}
        </ul>
      )}

      <div className={styles.actions}>
        <Link href={`/putovanje/${tripId}`} className="btn">
          {v.openTrip}
        </Link>
        <Link href={`/trosak/novi?putovanje=${tripId}`} className="text-action">
          {v.addTripCost}
        </Link>
      </div>
    </Sheet>
  );
}
