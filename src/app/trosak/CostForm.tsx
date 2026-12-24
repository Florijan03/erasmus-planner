"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  formatMoney,
  formatMonth,
  overview,
  parseAmount,
  type Category,
  type Cost,
  type MonthKey,
} from "@/plan";
import { deleteCost, saveCost, type CostFormState } from "./actions";
import styles from "./CostForm.module.css";

type Props = {
  stay: { arrivesOn: string; departsOn: string; months: MonthKey[] };
  categories: Category[];
  cost?: Cost;
};

function amountText(cents: number) {
  return formatMoney(cents).replace(/\s*€$/, "").replace(/ /g, "");
}

// Month choices: the stay's months, plus the Cost's own month if it now falls
// outside the stay, so editing never silently changes it.
function monthOptions(months: MonthKey[], ...current: (string | null | undefined)[]) {
  const extra = current.filter((m): m is string => !!m && !months.includes(m));
  return [...months, ...extra].sort();
}

export function CostForm({ stay, categories, cost }: Props) {
  const r = cost?.recurrence;
  const [name, setName] = useState(cost?.name ?? "");
  const [amount, setAmount] = useState(cost ? amountText(cost.amount) : "");
  const [categoryId, setCategoryId] = useState(cost?.categoryId ?? "");
  const [recurrence, setRecurrence] = useState<"monthly" | "one_off">(
    r?.kind === "one-off" ? "one_off" : "monthly",
  );
  const [startMonth, setStartMonth] = useState(r?.kind === "monthly" ? (r.startMonth ?? "") : "");
  const [endMonth, setEndMonth] = useState(r?.kind === "monthly" ? (r.endMonth ?? "") : "");
  const [month, setMonth] = useState(r?.kind === "one-off" ? r.month : (stay.months[0] ?? ""));
  const [note, setNote] = useState(cost?.note ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [state, save, saving] = useActionState(saveCost, {} as CostFormState);
  const [deleteState, remove, deleting] = useActionState(
    () => deleteCost(cost!.id),
    {} as CostFormState,
  );

  // A live preview of what this Cost adds to the whole Erasmus Stay.
  const cents = parseAmount(amount);
  const draft: Cost = {
    id: "draft",
    createdBy: "me",
    name,
    amount: cents ?? 0,
    categoryId,
    sharing: "personal",
    recurrence:
      recurrence === "one_off"
        ? { kind: "one-off", month }
        : { kind: "monthly", startMonth: startMonth || null, endMonth: endMonth || null },
  };
  const [line] = overview({ ...stay, costs: [draft] }, "me").costs;

  const error = state.error ?? deleteState.error;

  return (
    <>
      <form action={save} className={styles.form}>
        {cost && <input type="hidden" name="id" value={cost.id} />}

        <label className={styles.field}>
          <span>Naziv</span>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Najam sobe"
            autoComplete="off"
            required
          />
        </label>

        <label className={styles.field}>
          <span>Iznos</span>
          <span className={styles.amount}>
            <input
              name="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="0"
              autoComplete="off"
              required
            />
            <b>€</b>
          </span>
        </label>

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

        <fieldset className={styles.field}>
          <legend>Kategorija</legend>
          <div className={styles.chips}>
            {categories.map((c) => (
              <label key={c.id}>
                <input
                  type="radio"
                  name="categoryId"
                  value={c.id}
                  checked={categoryId === c.id}
                  onChange={() => setCategoryId(c.id)}
                  required
                />
                <span className={c.kind === "built-in" ? undefined : styles.own}>
                  {c.name}
                  {c.kind === "shared" && <small> · zajednička</small>}
                </span>
              </label>
            ))}
            <Link href="/kategorije" className={styles.newCategory}>
              + nova
            </Link>
          </div>
        </fieldset>

        <label className={styles.field}>
          <span>Bilješka <small>(nije obavezno)</small></span>
          <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </label>

        <p className={styles.preview}>
          {cents === null ? (
            "Upiši iznos da vidiš koliko je to za cijeli boravak."
          ) : line.months.length === 0 ? (
            <span className={styles.outside}>Ovaj trošak je izvan boravka i ne ulazi u zbroj.</span>
          ) : (
            <>
              Za cijeli boravak: <b className="num">{formatMoney(line.total)}</b>
              {recurrence === "monthly" && ` (${line.months.length} × ${formatMoney(cents)})`}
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
        <form action={remove} className={styles.delete}>
          {confirmDelete ? (
            <>
              <span>Sigurno obrisati „{cost.name}”?</span>
              <button type="submit" className={styles.danger} disabled={deleting}>
                {deleting ? "Brišem…" : "Da, obriši"}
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
    </>
  );
}
