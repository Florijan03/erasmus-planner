import { describe, expect, it } from "vitest";
import { isPaid, monthToTick, monthView, overview, tripView, type Cost, type Payment, type StayPlan, type Trip } from "@/plan";

const ME = "me";
const FRIEND = "friend";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };
const everyMonth = { kind: "monthly", startMonth: null, endMonth: null } as const;

const rent: Cost = {
  id: "rent",
  createdBy: ME,
  name: "Najam stana",
  amount: 84000,
  categoryId: "stanovanje",
  recurrence: everyMonth,
  sharing: "shared",
  split: { mode: "percent", shares: [{ studentId: ME, value: 5000 }, { studentId: FRIEND, value: 5000 }] },
};
const deposit: Cost = {
  id: "deposit",
  createdBy: ME,
  name: "Polog",
  amount: 42000,
  categoryId: "stanovanje",
  recurrence: { kind: "one-off", month: "2026-09" },
  sharing: "personal",
};
const madrid: Trip = { id: "madrid", createdBy: ME, name: "Madrid", startsOn: "2026-10-16", endsOn: "2026-10-18", participantIds: [ME] };
const train: Cost = {
  id: "train",
  createdBy: ME,
  name: "Vlak",
  amount: 8000,
  categoryId: "prijevoz",
  recurrence: { kind: "one-off", month: "2026-10" },
  tripId: "madrid",
  sharing: "personal",
};
const hostel: Cost = { ...train, id: "hostel", name: "Hostel", amount: 12500 };

const plan = (payments: Payment[]): StayPlan => ({ ...stay, trips: [madrid], costs: [rent, deposit, train, hostel], payments });

describe("paying Costs", () => {
  it("pays a Monthly Cost month by month", () => {
    const p = plan([{ costId: "rent", month: "2026-10" }]);
    expect(isPaid(p, rent, "2026-10")).toBe(true);
    expect(isPaid(p, rent, "2026-11")).toBe(false);
  });

  it("pays a One-off Cost and a Trip Cost once, whatever month they fall in", () => {
    const p = plan([{ costId: "deposit", month: null }, { costId: "train", month: null }]);
    expect(isPaid(p, deposit, "2026-09")).toBe(true);
    expect(isPaid(p, train, "2026-10")).toBe(true);
  });

  it("takes only my Share of a Shared Cost off what I still need", () => {
    const october = monthView(plan([{ costId: "rent", month: "2026-10" }]), ME, "2026-10");
    expect(october.categories[0]).toMatchObject({ categoryId: "stanovanje", total: 42000, paid: 42000 });
    expect(october.total - october.paid).toBe(20500);
  });

  it("adds a Trip's paid Costs up on its row in the month and on the Trip", () => {
    const p = plan([{ costId: "train", month: null }]);
    expect(monthView(p, ME, "2026-10").trips).toEqual([{ trip: madrid, total: 20500, paid: 8000 }]);
    expect(tripView(p, ME, "madrid").myPaid).toBe(8000);
  });

  it("adds up what is paid per month and for the whole stay", () => {
    const result = overview(
      plan([
        { costId: "rent", month: "2026-09" },
        { costId: "deposit", month: null },
        { costId: "hostel", month: null },
      ]),
      ME,
    );
    expect(result.months.slice(0, 2)).toEqual([
      { month: "2026-09", total: 84000, paid: 84000 },
      { month: "2026-10", total: 62500, paid: 12500 },
    ]);
    expect(result.paid).toBe(42000 + 42000 + 12500);
  });

  it("counts nothing as paid until something is ticked", () => {
    expect(overview(plan([]), ME).paid).toBe(0);
  });
});

describe("the month a Monthly Cost is ticked for, opened without one", () => {
  const months = ["2026-09", "2026-10", "2026-11"];

  it("is this month while the Cost counts in it", () => {
    expect(monthToTick(months, "2026-10-14")).toBe("2026-10");
  });

  it("is the first month before the stay starts", () => {
    expect(monthToTick(months, "2026-07-01")).toBe("2026-09");
  });

  it("is the last month after it ends", () => {
    expect(monthToTick(months, "2027-02-01")).toBe("2026-11");
  });

  it("is nothing for a Cost that counts in no month", () => {
    expect(monthToTick([], "2026-10-14")).toBeNull();
  });
});
