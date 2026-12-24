import type { Category } from "./categories";
import type { Cents } from "./money";

export type SplitMode = "equal" | "percent" | "amount";

// How a Shared Cost is split. Each Share's value depends on the mode: none for
// equal, hundredths of a percent for percent (6000 is 60 %), cents for amount.
export type Split = {
  mode: SplitMode;
  shares: { studentId: string; value: number | null }[];
};

export type SplitProblem = "too-few" | "percent-sum" | "amount-sum";

// A stable order of Participants, so leftover cents always go to the same people.
function stable<T extends { studentId: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.studentId < b.studentId ? -1 : a.studentId > b.studentId ? 1 : 0));
}

// Splits `total` in proportion to `weights` (floored), then hands out the
// leftover cents one by one: largest remainder first, ties in stable order.
function apportion(total: Cents, weights: { studentId: string; weight: number }[]) {
  const sum = weights.reduce((s, w) => s + w.weight, 0);
  const parts = stable(weights).map((w) => {
    const exact = sum === 0 ? total / weights.length : (total * w.weight) / sum;
    return { studentId: w.studentId, amount: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let leftover = total - parts.reduce((s, p) => s + p.amount, 0);
  for (const part of [...parts].sort((a, b) => b.rest - a.rest)) {
    if (leftover <= 0) break;
    part.amount += 1;
    leftover -= 1;
  }
  return parts.map(({ studentId, amount }) => ({ studentId, amount }));
}

// Each Participant's Share of a Cost in cents, in a stable order. The Shares
// always add up exactly to the total.
export function shareAmounts(total: Cents, split: Split): { studentId: string; amount: Cents }[] {
  if (split.mode === "amount") {
    return stable(split.shares).map((s) => ({ studentId: s.studentId, amount: s.value ?? 0 }));
  }
  return apportion(
    total,
    split.shares.map((s) => ({ studentId: s.studentId, weight: split.mode === "equal" ? 1 : (s.value ?? 0) })),
  );
}

// Why a split can't be saved, or null when it can.
export function checkSplit(total: Cents, split: Split): SplitProblem | null {
  if (split.shares.length < 2) return "too-few";
  const sum = split.shares.reduce((s, share) => s + (share.value ?? 0), 0);
  if (split.mode === "percent" && sum !== 10000) return "percent-sum";
  if (split.mode === "amount" && sum !== total) return "amount-sum";
  return null;
}

// The Shares of Participants nobody has typed yet: what's left of the whole
// (10000 for percentages, the total for amounts), split equally between them.
export function fillRemainingShares(
  whole: number,
  typed: { studentId: string; value: number }[],
  rest: string[],
): { studentId: string; value: number }[] {
  const left = Math.max(0, whole - typed.reduce((s, t) => s + t.value, 0));
  return apportion(
    left,
    rest.map((studentId) => ({ studentId, weight: 1 })),
  ).map(({ studentId, amount }) => ({ studentId, value: amount }));
}

// When the total of a Cost split by amount changes, keep the same proportion.
export function redistributeAmounts(split: Split, newTotal: Cents): Split {
  const amounts = apportion(
    newTotal,
    split.shares.map((s) => ({ studentId: s.studentId, weight: s.value ?? 0 })),
  );
  return { mode: "amount", shares: amounts.map((a) => ({ studentId: a.studentId, value: a.amount })) };
}

// A Shared Cost's Category must be one that every Participant can see.
export function canPlaceInCategory(category: Category, participantIds: string[]): boolean {
  if (category.kind === "built-in") return true;
  const seers = [category.ownerId, ...category.participantIds];
  return participantIds.every((id) => seers.includes(id));
}
