"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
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
import { CategoryIcon } from "@/components/CategoryIcon";
import { useI18n } from "@/i18n/I18n";
import { useLeave } from "@/components/NavHistory";
import { deleteCost, restoreCost, saveCost, type CostError, type CostFormState } from "./actions";
import styles from "./CostForm.module.css";
import { keepOnFailure, sendKeeping } from "@/components/keepOnFailure";
import { Sheet } from "@/components/CostSheet";
import { createCategoryHere } from "@/app/(more)/kategorije/actions";
import { showToast } from "@/components/Toast";

// Which field a problem is about, to show it right under it.
const AMOUNT_ERRORS: CostError[] = ["amount", "amount-zero", "amount-too-big"];
const CATEGORY_ERRORS: CostError[] = ["category", "category-hidden"];

type Props = {
  stay: { arrivesOn: string; departsOn: string; months: MonthKey[] };
  categories: Category[];
  students: { id: string; name: string }[]; // everyone in the Erasmus Stay
  viewerId: string;
  cost?: Cost;
  copyOf?: Cost; // a new Cost starting from another one's values
  prefill?: { name?: string; note?: string; url?: string; categoryId?: string; planItemId?: string }; // e.g. from a Trip plan item
  trip?: Trip; // a Trip's Cost: one-off, in the Trip's start month
  returnTo?: "/"; // where to go after saving, when not the usual list
  onDone?: (created?: string) => void; // in a sheet over the screen: it closes instead of going back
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

export function CostForm({ stay, categories, students, viewerId, cost, copyOf, prefill, trip, returnTo, onDone }: Props) {
  const { lang, t } = useI18n();
  const f = t.costForm;
  // A copy fills the form from another Cost but is saved as a new one of mine.
  const from = cost ?? copyOf;
  const r = from?.recurrence;
  const createdBy = cost?.createdBy ?? viewerId;
  const isCreator = createdBy === viewerId;
  const nameOf = (id: string) => {
    if (id === viewerId) return t.you;
    return students.find((s) => s.id === id)?.name ?? t.otherStudent;
  };

  const [name, setName] = useState(from?.name ?? prefill?.name ?? "");
  const [amount, setAmount] = useState(from ? hundredthsText(from.amount) : "");
  const [categoryId, setCategoryId] = useState(from?.categoryId ?? prefill?.categoryId ?? "");
  const [recurrence, setRecurrence] = useState<"monthly" | "one_off">(
    r?.kind === "one-off" ? "one_off" : "monthly",
  );
  const [startMonth, setStartMonth] = useState(r?.kind === "monthly" ? (r.startMonth ?? "") : "");
  const [endMonth, setEndMonth] = useState(r?.kind === "monthly" ? (r.endMonth ?? "") : "");
  const [month, setMonth] = useState(r?.kind === "one-off" ? r.month : (stay.months[0] ?? ""));
  const [note, setNote] = useState(from?.note ?? prefill?.note ?? "");
  const [url, setUrl] = useState(from?.url ?? prefill?.url ?? "");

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
  const [showExtras, setShowExtras] = useState(false);
  const [found, setFound] = useState<CostError | null>(null);
  const [dismissed, setDismissed] = useState<CostFormState | null>(null);

  const [state, save, saving] = useActionState(keepOnFailure(saveCost, { error: "failed" } as CostFormState), {} as CostFormState);
  const [deleteState, remove, deleting] = useActionState(
    () => deleteCost(cost!.id),
    {} as CostFormState,
  );
  // Saved or binned: back where the form was opened, loaded again.
  const leave = useLeave();
  const done = state.done ?? deleteState.done;
  const categoryName = categories.find((c) => c.id === categoryId)?.name;
  const router = useRouter();
  const [newCategory, setNewCategory] = useState(false);
  useEffect(() => {
    if (!done) return;
    // What was done, as the form gives way to the screen it came from.
    const called = name.trim() || categoryName || "";
    if (deleteState.done && cost) {
      const id = cost.id;
      showToast({
        text: t.toast.binned(called),
        action: {
          label: t.toast.undo,
          run: async () => {
            const back = await restoreCost(id);
            router.refresh();
            showToast({ text: back.ok ? t.toast.restored(called) : t.toast.restoreFailed });
          },
        },
      });
    } else {
      // A new Cost can be taken back at once: it goes to the Bin.
      const created = state.created;
      showToast({
        text: t.toast.saved(called),
        action: created
          ? {
              label: t.toast.undo,
              run: async () => {
                const gone = await deleteCost(created);
                router.refresh();
                showToast({ text: gone.done ? t.toast.binned(called) : t.toast.undoFailed });
              },
            }
          : undefined,
      });
    }
    if (onDone && state.done) return onDone(state.created);
    leave(done, { previous: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per result
  }, [state, deleteState]);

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
  // How far the typed Shares are from the whole: + still to share out, − too much.
  const splitOff =
    split && splitMode !== "equal"
      ? (splitMode === "percent" ? 10000 : total) - split.shares.reduce((s, x) => s + (x.value ?? 0), 0)
      : 0;
  const off =
    splitMode === "percent" ? `${hundredthsText(Math.abs(splitOff))} %` : formatMoney(Math.abs(splitOff), lang);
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

  // Typing one Share fills in the others nobody has typed: 45 % leaves 55 %
  // for the other person. What the Student typed is never changed for them;
  // once every Share is typed, the note under them says what is left over or
  // missing. Emptying a Share hands it back to be filled in.
  function changeShare(id: string, text: string) {
    const nowTyped = text.trim() ? [...typed.filter((t) => t !== id), id] : typed.filter((t) => t !== id);
    const rest = people.filter((p) => !nowTyped.includes(p));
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
  // A missing amount or Category is said before sending; a problem shows
  // under its field and goes once something is changed.
  const errorCode = found ?? (state !== dismissed ? state.error : undefined) ?? deleteState.error;
  const error = errorCode ? f.errors[errorCode] : undefined;
  const at = !errorCode ? null : AMOUNT_ERRORS.includes(errorCode) ? "amount" : CATEGORY_ERRORS.includes(errorCode) ? "category" : "form";
  const errorNote = (id: string) => (
    <p id={id} className={styles.error} role="alert">
      {error}
    </p>
  );
  const clearError = () => {
    if (!found && state === dismissed) return;
    setFound(null);
    setDismissed(state);
  };
  const submit = sendKeeping(save);

  return (
    <>
      <form
        onSubmit={(e) => {
          const missing = cents === null ? "amount" : !categoryId ? "category" : null;
          setFound(missing);
          setDismissed(state);
          if (!missing) return submit(e);
          e.preventDefault();
          e.currentTarget.querySelector<HTMLElement>(missing === "amount" ? "[name=amount]" : "[name=categoryId]")?.focus({ preventScroll: true });
          // The note in sight, clear of the Spremi bar at the bottom.
          requestAnimationFrame(() =>
            document.getElementById(`cost-${missing}-error`)?.scrollIntoView({ block: "center", behavior: "smooth" }),
          );
        }}
        onChange={clearError}
        noValidate
        className={styles.form}
      >
        {cost && <input type="hidden" name="id" value={cost.id} />}
        {trip && <input type="hidden" name="tripId" value={trip.id} />}
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        {prefill?.planItemId && <input type="hidden" name="planItemId" value={prefill.planItemId} />}

        {/* On a computer: the amount and who pays on the left, the
            Category, link and note on the right. */}
        <div className={styles.colMain}>
          {/* The amount first, with what it does right under it. */}
          <div className={styles.top}>
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={categoryName ? f.nameOptional(categoryName) : f.namePlaceholder}
              aria-label={f.name}
              autoComplete="off"
              className={styles.nameInput}
            />
            <span className={styles.amount}>
              <input
                name="amount"
                value={amount}
                onChange={(e) => changeAmount(e.target.value)}
                inputMode="decimal"
                placeholder="0"
                aria-label={shared ? f.totalAmount : f.amount}
                autoComplete="off"
                required
                aria-invalid={at === "amount" || undefined}
                aria-describedby={at === "amount" ? "cost-amount-error" : undefined}
              />
              <b>€</b>
            </span>
          </div>
          <p className={styles.effect} aria-live="polite">
            {cents === null ? (
              <span>{f.effectEmpty}</span>
            ) : !line ? (
              <span>{f.previewNotMine}</span>
            ) : line.months.length === 0 ? (
              <span className={styles.warn}>{f.previewOutside}</span>
            ) : (
              <>
                {shared && (
                  <span>
                    {f.yourPartWord} <b className="num">{formatMoney(line.myAmount, lang)}</b>
                  </span>
                )}
                {!trip && recurrence === "monthly" && <span>{f.effectMonths(line.months.length)}</span>}
                <span>
                  <b className="num">{formatMoney(line.total, lang)}</b> {trip ? f.forTripWord : f.forStayWord}
                </span>
              </>
            )}
          </p>
          {at === "amount" && errorNote("cost-amount-error")}

          {/* What it is for, every time, right under how much. */}
          <fieldset className={`${styles.field} ${styles.categories}`}>
            <legend>{f.category}</legend>
            <div className={styles.categoryGrid}>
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
                      <CategoryIcon name={c.name} builtIn={c.kind === "built-in"} />
                      <small>{c.name}</small>
                    </span>
                  </label>
                );
              })}
              {!trip && (
                // A new Category right here: what is typed stays, and it is chosen.
                <button type="button" className={styles.newCategory} onClick={() => setNewCategory(true)}>
                  <b aria-hidden>+</b>
                  <small>{f.newCategory}</small>
                </button>
              )}
            </div>
            {at === "category" && errorNote("cost-category-error")}
            {shared && categories.some((c) => !canPlaceInCategory(c, people)) && (
              <small className={styles.hint}>
                {f.sharedNeedsCategory}
              </small>
            )}
          </fieldset>

          {!trip && (
            <>
              <fieldset className={styles.field}>
                <legend>{f.howOften}</legend>
                <div className={styles.segmented}>
                  {(
                    [
                      ["monthly", f.monthly],
                      ["one_off", f.once],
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
                    <span>{f.from}</span>
                    <select name="startMonth" value={startMonth} onChange={(e) => setStartMonth(e.target.value)}>
                      <option value="">{f.stayStart}</option>
                      {monthOptions(stay.months, startMonth).map((m) => (
                        <option key={m} value={m}>{formatMonth(m, lang)}</option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.field}>
                    <span>{f.to}</span>
                    <select name="endMonth" value={endMonth} onChange={(e) => setEndMonth(e.target.value)}>
                      <option value="">{f.stayEnd}</option>
                      {monthOptions(stay.months, endMonth).map((m) => (
                        <option key={m} value={m}>{formatMonth(m, lang)}</option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : (
                <label className={styles.field}>
                  <span>{f.month}</span>
                  <select name="month" value={month} onChange={(e) => setMonth(e.target.value)}>
                    {monthOptions(stay.months, month).map((m) => (
                      <option key={m} value={m}>{formatMonth(m, lang)}</option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}

        </div>

        <div className={styles.colSide}>
          {((others.length > 0 && !trip) || sharedTrip) && (
            <fieldset className={styles.field}>
              <legend>{f.whoPays}</legend>
              <input type="hidden" name="sharing" value={sharing === "per-person" ? "per_person" : sharing} />
              <div className={sharedTrip ? `${styles.segmented} ${styles.three}` : styles.segmented}>
                {(sharedTrip
                  ? ([
                      ["shared", f.together],
                      ["per-person", f.perPerson],
                      ["personal", f.justMine],
                    ] as const)
                  : ([
                      ["personal", f.justMe],
                      ["shared", f.together],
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
                  {f.perPersonHint(trip.participantIds.length, cents !== null ? formatMoney(total, lang) : null)}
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
                  <span>{f.private}</span>
                </label>
              )}

              {shared && (
                <div className={styles.split}>
                  <input type="hidden" name="splitMode" value={splitMode} />
                  <span className={styles.splitLabel}>{f.howSplit}</span>
                  <div className="segmented" role="radiogroup" aria-label={f.howSplit}>
                    {(
                      [
                        ["equal", f.equal],
                        ["percent", f.percent],
                        ["amount", f.byAmount],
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
                                disabled={id === createdBy || !isCreator}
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
                                aria-label={f.shareOf(nameOf(id))}
                              />
                              <small>{splitMode === "percent" ? "%" : "€"}</small>
                            </span>
                          )}
                          {on && (
                            <b className="num">{formatMoney(shareOf.get(id) ?? 0, lang)}</b>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {!isCreator && !sharedTrip && (
                    <small className={styles.hint}>{f.onlyCreatorRemoves(nameOf(createdBy))}</small>
                  )}
                  {cents !== null && splitProblem && (
                    <p className={styles.outside} role="status">
                      {f.splitProblems[splitProblem]}
                      {splitOff !== 0 && ` ${splitOff > 0 ? f.splitLeft(off) : f.splitOver(off)}`}
                    </p>
                  )}
                </div>
              )}
            </fieldset>
          )}

          {/* A link and a note are seldom needed: behind one line, open when filled. */}
          {showExtras || url || note ? (
            <>
            <label className={styles.field}>
              <span>
                {f.link} <small>{t.optional}</small>
              </span>
              <input
                name="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={f.linkPlaceholder}
                inputMode="url"
                autoCapitalize="off"
                autoComplete="off"
              />
            </label>

            <label className={styles.field}>
              <span>
                {f.note} <small>{t.optional}</small>
              </span>
              <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
            </label>
            </>
          ) : (
            <button type="button" className={`text-action ${styles.moreFields}`} onClick={() => setShowExtras(true)}>
              {f.linkOrNote}
            </button>
          )}

        </div>

        {at === "form" && errorNote("cost-form-error")}

        <div className={styles.actions}>
          <button type="submit" className={`btn ${styles.save}`} disabled={saving || deleting}>
            {saving ? t.saving : t.save}
          </button>
        </div>
      </form>
      {newCategory && (
        <NewCategory
          shareWith={shared ? people : []}
          onMade={(id) => {
            setCategoryId(id);
            setNewCategory(false);
            router.refresh();
          }}
          onClose={() => setNewCategory(false)}
        />
      )}

      {cost && (
        <Link href={`/trosak/novi?kopija=${cost.id}`} className={styles.copy}>
          {f.copy}
          <small>{f.copyHint}</small>
        </Link>
      )}

      {cost && isCreator && (
        <form action={remove} className={styles.delete}>
          {confirmDelete ? (
            <>
              <span>{f.deleteAsk(cost.name || categoryName || "")}</span>
              <button type="submit" className={styles.danger} disabled={deleting}>
                {deleting ? f.deleting : f.deleteYes}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)}>
                {t.cancel}
              </button>
            </>
          ) : (
            <button type="button" className={styles.danger} onClick={() => setConfirmDelete(true)}>
              {f.delete}
            </button>
          )}
        </form>
      )}
      {cost && !isCreator && (
        <p className={styles.hint}>{f.onlyCreatorDeletes(nameOf(createdBy))}</p>
      )}
    </>
  );
}

// "+ nova" in the form: a Category by name, for whoever carries the Cost.
function NewCategory({ shareWith, onMade, onClose }: { shareWith: string[]; onMade: (id: string) => void; onClose: () => void }) {
  const { t } = useI18n();
  const c = t.categories;
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [making, startMaking] = useTransition();
  return (
    <Sheet label={c.newShort} onClose={onClose}>
      <form
        className={styles.newCategoryForm}
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startMaking(async () => {
            const made = await createCategoryHere(name, shareWith).catch(() => ({ error: "spremanje" }) as { id?: string; error?: string });
            if (made.id) onMade(made.id);
            else setError(c.errors[made.error ?? "spremanje"] ?? c.errors.spremanje);
          });
        }}
      >
        <h2 className={styles.newCategoryTitle}>{c.newShort}</h2>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={c.namePlaceholder} aria-label={c.name} autoComplete="off" required />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn" disabled={making || !name.trim()}>
          {making ? t.saving : c.create}
        </button>
      </form>
    </Sheet>
  );
}
