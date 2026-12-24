"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  canPlaceInCategory,
  checkSplit,
  fillRemainingShares,
  formatMoney,
  formatMonth,
  overview,
  parseAmount,
  redistributeAmounts,
  shareAmounts,
  type Category,
  type Cost,
  type MonthKey,
  type Split,
  type SplitMode,
  type Trip,
} from "@/plan";
import { deleteCost, saveCost, type CostFormState } from "./actions";
import styles from "./CostForm.module.css";

type Props = {
  stay: { arrivesOn: string; departsOn: string; months: MonthKey[] };
  categories: Category[];
  students: { id: string; name: string }[]; // everyone in the Erasmus Stay
  viewerId: string;
  cost?: Cost;
  copyOf?: Cost; // a new Cost starting from another one's values
  trip?: Trip; // a Trip's Cost: one-off, in the Trip's start month
  returnTo?: "/"; // where to go after saving, when not the usual list
};

// Hundredths (cents, or hundredths of a percent) as a Student would type them.
function hundredthsText(value: number) {
  const whole = Math.floor(value / 100);
  const rest = value % 100;
  return rest ? `${whole},${String(rest).padStart(2, "0").replace(/0$/, "")}` : String(whole);
}

// Month choices: the stay's months, plus the Cost's own month if it now falls
// outside the stay, so editing never silently changes it.
function monthOptions(months: MonthKey[], ...current: (string | null | undefined)[]) {
  const extra = current.filter((m): m is string => !!m && !months.includes(m));
  return [...months, ...extra].sort();
}

// Starting values when switching to a percentage or amount split: an equal split.
function equalInputs(mode: SplitMode, ids: string[], total: number): Record<string, string> {
  const whole = mode === "percent" ? 10000 : total;
  const split: Split = { mode: "equal", shares: ids.map((studentId) => ({ studentId, value: null })) };
  return Object.fromEntries(shareAmounts(whole, split).map((s) => [s.studentId, hundredthsText(s.amount)]));
}

const SPLIT_PROBLEMS = {
  "too-few": "Odaberi barem još jednog sudionika.",
  "percent-sum": "Postoci moraju zajedno biti 100 %.",
  "amount-sum": "Iznosi moraju zajedno biti jednaki ukupnom iznosu.",
};

export function CostForm({ stay, categories, students, viewerId, cost, copyOf, trip, returnTo }: Props) {
  // A copy fills the form from another Cost but is saved as a new one of mine.
  const from = cost ?? copyOf;
  const r = from?.recurrence;
  const createdBy = cost?.createdBy ?? viewerId;
  const isCreator = createdBy === viewerId;
  const nameOf = (id: string) => {
    if (id === viewerId) return "ti";
    return students.find((s) => s.id === id)?.name ?? "drugi student";
  };

  const [name, setName] = useState(from?.name ?? "");
  const [amount, setAmount] = useState(from ? hundredthsText(from.amount) : "");
  const [categoryId, setCategoryId] = useState(from?.categoryId ?? "");
  const [recurrence, setRecurrence] = useState<"monthly" | "one_off">(
    r?.kind === "one-off" ? "one_off" : "monthly",
  );
  const [startMonth, setStartMonth] = useState(r?.kind === "monthly" ? (r.startMonth ?? "") : "");
  const [endMonth, setEndMonth] = useState(r?.kind === "monthly" ? (r.endMonth ?? "") : "");
  const [month, setMonth] = useState(r?.kind === "one-off" ? r.month : (stay.months[0] ?? ""));
  const [note, setNote] = useState(from?.note ?? "");

  // On a shared Trip a Cost is Shared by default; elsewhere it is Personal.
  const sharedTrip = !!trip && trip.participantIds.length > 1;
  const [sharing, setSharing] = useState<Cost["sharing"]>(
    from?.sharing ?? (sharedTrip ? "shared" : "personal"),
  );
  const [isPrivate, setIsPrivate] = useState(from?.isPrivate ?? false);
  const shared = sharing === "shared";
  const [participantIds, setParticipantIds] = useState<string[]>(
    from?.split?.shares.map((s) => s.studentId) ?? students.map((s) => s.id),
  );
  const [splitMode, setSplitMode] = useState<SplitMode>(from?.split?.mode ?? "equal");
  const [shareInputs, setShareInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (from?.split?.shares ?? []).map((s) => [s.studentId, s.value === null ? "" : hundredthsText(s.value)]),
    ),
  );
  // Whose Shares the Student typed, oldest first; everyone else gets the rest.
  const [typed, setTyped] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [state, save, saving] = useActionState(saveCost, {} as CostFormState);
  const [deleteState, remove, deleting] = useActionState(
    () => deleteCost(cost!.id),
    {} as CostFormState,
  );

  const cents = parseAmount(amount);
  const total = cents ?? 0;
  // The creator always takes part; everyone else can be ticked on or off.
  // Who carries a Shared Cost: everyone on a shared Trip, or the creator and
  // whoever else is ticked.
  const people = !shared
    ? [createdBy]
    : sharedTrip
      ? trip.participantIds
      : [createdBy, ...participantIds.filter((id) => id !== createdBy)];
  const split: Split | null = shared
    ? {
        mode: splitMode,
        shares: people.map((studentId) => ({
          studentId,
          value: splitMode === "equal" ? null : (parseAmount(shareInputs[studentId] ?? "") ?? 0),
        })),
      }
    : null;
  const splitProblem = split ? checkSplit(total, split) : null;
  const shareOf = new Map(split ? shareAmounts(total, split).map((s) => [s.studentId, s.amount]) : []);

  function changeAmount(text: string) {
    // An amount split follows a new total in the same proportion.
    const next = parseAmount(text);
    if (shared && splitMode === "amount" && split && next !== null && checkSplit(total, split) === null) {
      const moved = redistributeAmounts(split, next);
      setShareInputs(Object.fromEntries(moved.shares.map((s) => [s.studentId, hundredthsText(s.value ?? 0)])));
    }
    setAmount(text);
  }

  function changeMode(mode: SplitMode) {
    setSplitMode(mode);
    setTyped([]);
    if (mode !== "equal") setShareInputs(equalInputs(mode, people, total));
  }

  // Typing one Share fills in the others: 45 % leaves 55 % for the other person.
  function changeShare(id: string, text: string) {
    let nowTyped = [...typed.filter((t) => t !== id), id];
    let rest = people.filter((p) => !nowTyped.includes(p));
    if (rest.length === 0) {
      nowTyped = [id];
      rest = people.filter((p) => p !== id);
    }
    const inputs = { ...shareInputs, [id]: text };
    const filled = fillRemainingShares(
      splitMode === "percent" ? 10000 : total,
      nowTyped.map((studentId) => ({ studentId, value: parseAmount(inputs[studentId] ?? "") ?? 0 })),
      rest,
    );
    for (const f of filled) inputs[f.studentId] = hundredthsText(f.value);
    setTyped(nowTyped);
    setShareInputs(inputs);
  }

  function toggle(id: string, on: boolean) {
    const next = on ? [...participantIds, id] : participantIds.filter((p) => p !== id);
    setParticipantIds(next);
    const nextPeople = [createdBy, ...next.filter((p) => p !== createdBy)];
    setTyped([]);
    if (splitMode !== "equal") setShareInputs(equalInputs(splitMode, nextPeople, total));
  }

  // A live preview of what this Cost adds to my whole Erasmus Stay.
  const draft: Cost = {
    id: "draft",
    createdBy,
    name,
    amount: total,
    categoryId,
    tripId: trip?.id ?? null,
    sharing,
    split,
    isPrivate,
    recurrence:
      recurrence === "one_off"
        ? { kind: "one-off", month }
        : { kind: "monthly", startMonth: startMonth || null, endMonth: endMonth || null },
  };
  const [line] = overview({ ...stay, trips: trip ? [trip] : [], costs: [draft] }, viewerId).costs;
  const others = students.filter((s) => s.id !== createdBy);
  const error = state.error ?? deleteState.error;

  return (
    <>
      <form action={save} className={styles.form}>
        {cost && <input type="hidden" name="id" value={cost.id} />}
        {trip && <input type="hidden" name="tripId" value={trip.id} />}
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}

        <label className={styles.field}>
          <span>Naziv</span>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Najam stana"
            autoComplete="off"
            required
          />
        </label>

        <label className={styles.field}>
          <span>{shared ? "Ukupan iznos" : "Iznos"}</span>
          <span className={styles.amount}>
            <input
              name="amount"
              value={amount}
              onChange={(e) => changeAmount(e.target.value)}
              inputMode="decimal"
              placeholder="0"
              autoComplete="off"
              required
            />
            <b>€</b>
          </span>
        </label>

        {!trip && (
          <>
            <fieldset className={styles.field}>
              <legend>Koliko često</legend>
              <div className={styles.segmented}>
                {(
                  [
                    ["monthly", "Svaki mjesec"],
                    ["one_off", "Jednom"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="recurrence"
                      value={value}
                      checked={recurrence === value}
                      onChange={() => setRecurrence(value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {recurrence === "monthly" ? (
              <div className={styles.pair}>
                <label className={styles.field}>
                  <span>Od</span>
                  <select name="startMonth" value={startMonth} onChange={(e) => setStartMonth(e.target.value)}>
                    <option value="">početka boravka</option>
                    {monthOptions(stay.months, startMonth).map((m) => (
                      <option key={m} value={m}>{formatMonth(m)}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.field}>
                  <span>Do</span>
                  <select name="endMonth" value={endMonth} onChange={(e) => setEndMonth(e.target.value)}>
                    <option value="">kraja boravka</option>
                    {monthOptions(stay.months, endMonth).map((m) => (
                      <option key={m} value={m}>{formatMonth(m)}</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <label className={styles.field}>
                <span>Mjesec</span>
                <select name="month" value={month} onChange={(e) => setMonth(e.target.value)}>
                  {monthOptions(stay.months, month).map((m) => (
                    <option key={m} value={m}>{formatMonth(m)}</option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}

        {((others.length > 0 && !trip) || sharedTrip) && (
          <fieldset className={styles.field}>
            <legend>Tko plaća</legend>
            <input type="hidden" name="sharing" value={sharing === "per-person" ? "per_person" : sharing} />
            <div className={sharedTrip ? `${styles.segmented} ${styles.three}` : styles.segmented}>
              {(sharedTrip
                ? ([
                    ["shared", "Zajedno"],
                    ["per-person", "Po osobi"],
                    ["personal", "Samo moj"],
                  ] as const)
                : ([
                    ["personal", "Samo ja"],
                    ["shared", "Zajedno"],
                  ] as const)
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="sharingChoice"
                    checked={sharing === value}
                    disabled={!isCreator}
                    onChange={() => setSharing(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            {sharing === "per-person" && trip && (
              <p className={styles.hint}>
                Svatko od {trip.participantIds.length} na putovanju plaća puni iznos
                {cents !== null && ` (${formatMoney(total)})`}.
              </p>
            )}

            {sharing === "personal" && sharedTrip && (
              <label className={styles.private}>
                <input
                  type="checkbox"
                  name="isPrivate"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                />
                <span>Privatno: vidim ga samo ja, ne i ostali na putovanju</span>
              </label>
            )}

            {shared && (
              <div className={styles.split}>
                <input type="hidden" name="splitMode" value={splitMode} />
                <div className={styles.modes} role="radiogroup" aria-label="Kako dijelimo">
                  {(
                    [
                      ["equal", "Jednako"],
                      ["percent", "Postotak"],
                      ["amount", "Iznos"],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={splitMode === mode}
                      onClick={() => changeMode(mode)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <ul className={styles.people}>
                  {(sharedTrip ? people : [createdBy, ...others.map((s) => s.id)]).map((id) => {
                    const on = people.includes(id);
                    return (
                      <li key={id} className={on ? undefined : styles.off}>
                        <label className={styles.person}>
                          {/* On a shared Trip everyone on it shares; no choosing. */}
                          {!sharedTrip && (
                            <input
                              type="checkbox"
                              name="participantIds"
                              value={id}
                              checked={on}
                              disabled={id === createdBy}
                              onChange={(e) => toggle(id, e.target.checked)}
                            />
                          )}
                          <span>{nameOf(id)}</span>
                        </label>
                        {on && splitMode !== "equal" && (
                          <span className={styles.shareInput}>
                            <input
                              name={`share_${id}`}
                              value={shareInputs[id] ?? ""}
                              onChange={(e) => changeShare(id, e.target.value)}
                              inputMode="decimal"
                              aria-label={`Udio: ${nameOf(id)}`}
                            />
                            <small>{splitMode === "percent" ? "%" : "€"}</small>
                          </span>
                        )}
                        {on && (
                          <b className="num">{formatMoney(shareOf.get(id) ?? 0)}</b>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {cents !== null && splitProblem && (
                  <p className={styles.outside}>{SPLIT_PROBLEMS[splitProblem]}</p>
                )}
              </div>
            )}
          </fieldset>
        )}

        <fieldset className={styles.field}>
          <legend>Kategorija</legend>
          <div className={styles.chips}>
            {categories.map((c) => {
              const allowed = canPlaceInCategory(c, people);
              return (
                <label key={c.id} className={allowed ? undefined : styles.unavailable}>
                  <input
                    type="radio"
                    name="categoryId"
                    value={c.id}
                    checked={categoryId === c.id}
                    onChange={() => setCategoryId(c.id)}
                    disabled={!allowed}
                    required
                  />
                  <span className={c.kind === "built-in" ? undefined : styles.own}>
                    {c.name}
                    {c.kind === "shared" && <small> · zajednička</small>}
                  </span>
                </label>
              );
            })}
            {!trip && (
              <Link href="/kategorije" className={styles.newCategory}>
                + nova
              </Link>
            )}
          </div>
          {shared && categories.some((c) => !canPlaceInCategory(c, people)) && (
            <small className={styles.hint}>
              Zajednički trošak može biti samo u kategoriji koju vide svi sudionici.
            </small>
          )}
        </fieldset>

        <label className={styles.field}>
          <span>Bilješka <small>(nije obavezno)</small></span>
          <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </label>

        <p className={styles.preview}>
          {cents === null ? (
            "Upiši iznos da vidiš koliko je to za cijeli boravak."
          ) : !line ? (
            "Ne sudjeluješ u ovom trošku pa ne ulazi u tvoj plan."
          ) : line.months.length === 0 ? (
            <span className={styles.outside}>Ovaj trošak je izvan boravka i ne ulazi u zbroj.</span>
          ) : (
            <>
              {trip ? "Za putovanje: " : shared ? "Tvoj dio za cijeli boravak: " : "Za cijeli boravak: "}
              <b className="num">{formatMoney(line.total)}</b>
              {!trip && recurrence === "monthly" && ` (${line.months.length} × ${formatMoney(line.myAmount)})`}
            </>
          )}
        </p>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button type="submit" className={`btn ${styles.save}`} disabled={saving || deleting}>
            {saving ? "Spremam…" : "Spremi"}
          </button>
        </div>
      </form>

      {cost && (
        <Link href={`/trosak/novi?kopija=${cost.id}`} className={styles.copy}>
          Kopiraj trošak
          <small>novi trošak s istim podacima, npr. s drugim iznosom</small>
        </Link>
      )}

      {cost && isCreator && (
        <form action={remove} className={styles.delete}>
          {confirmDelete ? (
            <>
              <span>Premjestiti „{cost.name}” u Koš? Odande ga možeš vratiti.</span>
              <button type="submit" className={styles.danger} disabled={deleting}>
                {deleting ? "Premještam…" : "Da, u koš"}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)}>
                Odustani
              </button>
            </>
          ) : (
            <button type="button" className={styles.danger} onClick={() => setConfirmDelete(true)}>
              Obriši trošak
            </button>
          )}
        </form>
      )}
      {cost && !isCreator && (
        <p className={styles.hint}>Obrisati ga može samo {nameOf(createdBy)}, jer ga je dodao/la.</p>
      )}
    </>
  );
}
