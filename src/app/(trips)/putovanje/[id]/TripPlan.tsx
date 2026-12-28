"use client";

import { BinIcon, PencilIcon } from "@/components/Icons";
import Link from "next/link";
import { useActionState, useEffect, useLayoutEffect, useOptimistic, useState, useTransition } from "react";
import { Sheet } from "@/components/CostSheet";
import { useI18n } from "@/i18n/I18n";
import { linkHost, nextPlanStatus, PLAN_KINDS, planGroups, type PlanItem, type PlanKind, type PlanStatus } from "@/plan";
import { deletePlanItem, savePlanItem, setPlanStatus, type PlanFormState } from "../planActions";
import styles from "./plan.module.css";

type Student = { id: string; name: string };

const KIND_ICONS: Record<PlanKind, React.ReactNode> = {
  visit: (
    <>
      <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  eat: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-1.7 1.5-2.5 3.5-2.5 6s1 3 2.5 3v9" />,
  try: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 17l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
  other: (
    <>
      <circle cx="6" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="18" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
};

function Icon({ children, size = 16 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const LINK_ICON = (
  <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
);

// A Trip's plan by kind. The circle ticks an item off (it moves to the bottom
// of its group, crossed out); the rest of the row opens the item.
export function TripPlan({
  items,
  costIds,
  tripId,
  students,
  adding,
  onAddingChange,
}: {
  items: PlanItem[];
  costIds: string[];
  tripId: string;
  students: Student[];
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
}) {
  const { t } = useI18n();
  const p = t.plan;
  const [shown, setStatus] = useOptimistic(items, (list, change: { id: string; status: PlanStatus }) =>
    list.map((item) => (item.id === change.id ? { ...item, status: change.status } : item)),
  );
  const [, startTransition] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  // Closed when the Student leaves the Trip (e.g. turning an item into a
  // Cost), so it isn't found open on coming back.
  useLayoutEffect(() => () => setOpenId(null), []);
  const opened = shown.find((item) => item.id === openId);
  const done = shown.filter((item) => item.status === "done").length;

  function changeStatus(item: PlanItem, status: PlanStatus) {
    startTransition(async () => {
      setStatus({ id: item.id, status });
      await setPlanStatus(item.id, tripId, status);
    });
  }

  return (
    <>
      {shown.length === 0 ? (
        <p className={styles.empty}>{p.empty}</p>
      ) : (
        <>
          <div className={styles.progress}>
            <span aria-hidden>
              <i style={{ width: `${(done / shown.length) * 100}%` }} />
            </span>
            <small>{p.progress(done, shown.length)}</small>
          </div>
          {planGroups(shown).map((group) => (
            <section key={group.kind} className={styles.group}>
              <h2>
                <span>
                  <Icon>{KIND_ICONS[group.kind]}</Icon>
                  {p.kinds[group.kind]}
                </span>
                <small>
                  {group.done}/{group.total}
                </small>
              </h2>
              <ul className={styles.list}>
                {group.items.map((item) => {
                  const isDone = item.status === "done";
                  return (
                    <li key={item.id} className={isDone ? styles.done : undefined}>
                      <button
                        type="button"
                        className={styles.tick}
                        aria-pressed={isDone}
                        aria-label={isDone ? p.markUndone(item.name) : p.markDone(item.name)}
                        onClick={() => changeStatus(item, nextPlanStatus(item.status))}
                      >
                        {isDone && (
                          <Icon size={14}>
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </Icon>
                        )}
                      </button>
                      <button type="button" className={styles.item} onClick={() => setOpenId(item.id)}>
                        <b>{item.name}</b>
                        {item.url && (
                          <span className={styles.host}>
                            <Icon size={13}>{LINK_ICON}</Icon>
                            {linkHost(item.url)}
                          </span>
                        )}
                        {item.note && <small>{item.note}</small>}
                      </button>
                      {item.status === "booked" && <span className={styles.booked}>{p.booked}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      )}

      {adding && (
        <Sheet label={p.newTitle} onClose={() => onAddingChange(false)}>
          <h2 className={styles.sheetTitle}>{p.newTitle}</h2>
          <PlanForm tripId={tripId} onDone={() => onAddingChange(false)} />
        </Sheet>
      )}

      {opened && (
        <ItemSheet
          key={opened.id}
          item={opened}
          costId={opened.costId && costIds.includes(opened.costId) ? opened.costId : null}
          tripId={tripId}
          students={students}
          onStatus={(status) => changeStatus(opened, status)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

// The kind as four buttons with icons, the name, a link and a note.
function PlanForm({ tripId, item, onDone }: { tripId: string; item?: PlanItem; onDone: () => void }) {
  const { t } = useI18n();
  const p = t.plan;
  const [kind, setKind] = useState<PlanKind>(item?.kind ?? "visit");
  const [state, save, saving] = useActionState(savePlanItem, {} as PlanFormState);
  useEffect(() => {
    if (state.saved) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per save
  }, [state.saved]);

  return (
    <form action={save} className={styles.form}>
      <input type="hidden" name="tripId" value={tripId} />
      {item && <input type="hidden" name="id" value={item.id} />}
      <fieldset className={styles.kinds}>
        <legend className="sr-only">{p.kind}</legend>
        {PLAN_KINDS.map((k) => (
          <label key={k}>
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
            <span>
              <Icon size={18}>{KIND_ICONS[k]}</Icon>
              {p.kinds[k]}
            </span>
          </label>
        ))}
      </fieldset>
      <input name="name" defaultValue={item?.name} placeholder={p.namePlaceholder} aria-label={p.name} required autoComplete="off" />
      <input name="url" defaultValue={item?.url ?? ""} placeholder={p.linkPlaceholder} aria-label={p.link} inputMode="url" autoComplete="off" />
      <textarea name="note" defaultValue={item?.note ?? ""} placeholder={p.notePlaceholder} aria-label={p.note} rows={2} />
      {state.error && (
        <p className={styles.error} role="alert">
          {p.errors[state.error]}
        </p>
      )}
      <button type="submit" className={`btn ${styles.submit}`} disabled={saving}>
        {saving ? p.saving : item ? p.save : p.add}
      </button>
    </form>
  );
}

// One item: its kind and who added it, its note and link, its status, and
// turning it into a Trip Cost, or editing the Cost it already became.
function ItemSheet({
  item,
  costId,
  tripId,
  students,
  onStatus,
  onClose,
}: {
  item: PlanItem;
  costId: string | null; // the Cost it was turned into, if that is still there
  tripId: string;
  students: Student[];
  onStatus: (status: PlanStatus) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const p = t.plan;
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const author = students.find((s) => s.id === item.createdBy)?.name;

  return (
    <Sheet label={item.name} onClose={onClose}>
      {editing ? (
        <>
          <h2 className={styles.sheetTitle}>{p.editTitle}</h2>
          <PlanForm tripId={tripId} item={item} onDone={() => setEditing(false)} />
        </>
      ) : (
        <>
          <span className={styles.kindLine}>
            <span className={styles.kindIcon} aria-hidden>
              <Icon>{KIND_ICONS[item.kind]}</Icon>
            </span>
            {p.kinds[item.kind]}
            {author && ` · ${author}`}
          </span>
          <h2 className={styles.sheetTitle}>{item.name}</h2>
          {item.note && (
            <p className={styles.note}>
              <small>{p.note}</small>
              {item.note}
            </p>
          )}
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
              <Icon size={15}>{LINK_ICON}</Icon>
              {linkHost(item.url)}
              <span>{p.open} ›</span>
            </a>
          )}
          <div className={styles.statuses} role="radiogroup" aria-label={p.status}>
            {(["want", "booked", "done"] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="radio"
                aria-checked={item.status === status}
                onClick={() => onStatus(status)}
              >
                {p.statuses[status]}
              </button>
            ))}
          </div>
          <div className={styles.actions}>
            {costId ? (
              <Link href={`/trosak/${costId}/uredi`} className={styles.primary} onClick={onClose}>
                {p.editCost}
              </Link>
            ) : (
              <Link href={`/trosak/novi?putovanje=${tripId}&stavka=${item.id}`} className={styles.primary} onClick={onClose}>
                {p.toCost}
              </Link>
            )}
            {confirming ? (
              <>
                <button
                  type="button"
                  className={styles.danger}
                  disabled={deleting}
                  onClick={() =>
                    startDeleting(async () => {
                      if (await deletePlanItem(item.id, tripId)) onClose();
                    })
                  }
                >
                  {p.deleteYes}
                </button>
                <button type="button" onClick={() => setConfirming(false)}>
                  {p.cancel}
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setEditing(true)}>
                  <PencilIcon />
                  {p.edit}
                </button>
                <button type="button" className={styles.danger} onClick={() => setConfirming(true)}>
                  <BinIcon />
                  {p.delete}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}
