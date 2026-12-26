"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { deleteCost } from "@/app/trosak/actions";
import { useI18n } from "@/i18n/I18n";
import {
  costDetails,
  describeRecurrence,
  formatDate,
  formatMoney,
  liveTrips,
  tripView,
  type CostDetails,
  type StayPlan,
} from "@/plan";
import { CategoryIcon } from "./CategoryIcon";
import { tripColours } from "./tripColor";
import { useDragToClose } from "./useDragToClose";
import styles from "./CostSheet.module.css";

type Student = { id: string; name: string };
type Category = { id: string; name: string; kind: string };
type Opened = { kind: "cost" | "trip"; id: string } | null;
const Open = createContext<(opened: Opened) => void>(() => {});

// Tapping a Cost or a Trip first shows it in a sheet from the bottom. Pulled
// down the sheet closes; pulled up it opens the Cost's or the Trip's screen.
export function CostSheetProvider({
  plan,
  viewerId,
  students,
  categories,
  query = "",
  children,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  categories?: Category[]; // the Trip Categories on a Trip; else the plan's
  query?: string; // added to a Cost's links, e.g. "?od=pregled"
  children: React.ReactNode;
}) {
  const [opened, setOpened] = useState<Opened>(null);
  // Closed again when Next.js hides the page.
  useLayoutEffect(() => () => setOpened(null), []);
  const close = () => setOpened(null);
  return (
    <Open.Provider value={setOpened}>
      {children}
      {opened?.kind === "cost" && (
        <CostSheet
          key={opened.id}
          plan={plan}
          viewerId={viewerId}
          students={students}
          categories={categories ?? plan.categories ?? []}
          costId={opened.id}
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
export function CostButton({ costId, className, children }: { costId: string; className?: string; children: React.ReactNode }) {
  const open = useContext(Open);
  return (
    <button type="button" className={className} onClick={() => open({ kind: "cost", id: costId })}>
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

// The small mark after a Cost's name in a list when it has a note.
export function NoteMark() {
  const { t } = useI18n();
  return (
    <span className={styles.noteMark} role="img" aria-label={t.costView.hasNote}>
      📝
    </span>
  );
}

// A sheet from the bottom over the screen, which stays visible behind it.
function Sheet({
  label,
  hint,
  head,
  onClose,
  onExpand,
  children,
}: {
  label: string;
  hint: string;
  head: React.ReactNode;
  onClose: () => void;
  onExpand: () => void;
  children: React.ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const dragHandle = useDragToClose(onClose, onExpand);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    sheet.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <>
      <button type="button" className={styles.backdrop} aria-label={label} tabIndex={-1} onClick={onClose} />
      <div ref={sheet} className={styles.sheet} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {/* Pulled by the handle or the title: down closes, up opens the screen. */}
        <div className={styles.handle} {...dragHandle}>
          <span className={styles.grab} aria-hidden />
          <button type="button" className={styles.pullHint} onClick={onExpand}>
            ⌃ {hint}
          </button>
          {head}
        </div>
        {children}
      </div>
    </>
  );
}

// What a Cost means for me, on the sheet and on the Cost's own screen.
export function CostFacts({
  details,
  students,
  categories,
  viewerId,
  withTitle = true,
}: {
  details: CostDetails;
  students: Student[];
  categories: Category[];
  viewerId: string;
  withTitle?: boolean; // the Cost's screen has the name as its title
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

  return (
    <>
      {withTitle && (
        <div className={styles.head}>
          <h2>{cost.name}</h2>
          <span className={styles.tag}>{tag}</span>
        </div>
      )}
      {category && (
        <span className={styles.category}>
          <span className={styles.icon} aria-hidden>
            <CategoryIcon name={category.name} builtIn={category.kind === "built-in"} />
          </span>
          {category.name}
          {!withTitle && ` · ${tag}`}
        </span>
      )}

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
    </>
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

  function bin() {
    setError(null);
    startBinning(async () => {
      const result = await deleteCost(cost.id);
      if (result.error) setError(t.costForm.errors[result.error] ?? null);
      else if (result.done) onBinned(result.done);
    });
  }

  return (
    <>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        {editHref && details.canEdit && (
          <Link href={editHref} className={styles.primary}>
            {v.edit}
          </Link>
        )}
        <Link href={`/trosak/novi?kopija=${cost.id}`}>{v.copy}</Link>
        {details.canBin && (
          <button type="button" className={styles.danger} onClick={bin} disabled={binning}>
            {binning ? v.binning : v.bin}
          </button>
        )}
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
  query,
  onClose,
}: {
  plan: StayPlan;
  viewerId: string;
  students: Student[];
  categories: Category[];
  costId: string;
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

function nightsOf(trip: { startsOn: string; endsOn: string }) {
  return Math.round((Date.parse(trip.endsOn) - Date.parse(trip.startsOn)) / 86_400_000);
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
  const lines = view.categories.flatMap((c) => c.costs).sort((a, b) => b.cost.amount - a.cost.amount);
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
          <h2>{trip.name}</h2>
          <small>
            {formatDate(trip.startsOn, lang)} – {formatDate(trip.endsOn, lang)} · {t.dates.nights(nightsOf(trip))}
          </small>
          <span className={styles.avatars} aria-label={trip.participantIds.map(nameOf).join(", ")}>
            {trip.participantIds.map((id) => (
              <span key={id} className={id === viewerId ? styles.me : undefined}>
                {(students.find((s) => s.id === id)?.name ?? nameOf(id))[0]?.toUpperCase()}
              </span>
            ))}
          </span>
        </div>
      }
      onClose={onClose}
      onExpand={() => router.push(`/putovanje/${tripId}`)}
    >
      <div className={styles.split}>
        <div>
          <small>{shared ? t.trip.yourPartLabel : t.trip.tripTotalLabel}</small>
          <b className="num">{formatMoney(view.myTotal, lang)}</b>
        </div>
        {shared && (
          <div>
            <small>{t.trip.wholeTripLabel}</small>
            <b className="num">{formatMoney(view.total, lang)}</b>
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
              <b className="num">{formatMoney(line.cost.amount, lang)}</b>
            </li>
          ))}
          {lines.length > shown.length && <li className={styles.more}>{v.moreCosts(lines.length - shown.length)}</li>}
        </ul>
      )}

      <div className={styles.actions}>
        <Link href={`/putovanje/${tripId}`} className={styles.primary}>
          {v.openTrip}
        </Link>
        <Link href={`/trosak/novi?putovanje=${tripId}`} className={styles.wide}>
          {v.addTripCost}
        </Link>
      </div>
    </Sheet>
  );
}
