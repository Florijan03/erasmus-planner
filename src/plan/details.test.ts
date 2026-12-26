import { describe, expect, it } from "vitest";
import { costDetails, nameUnnamedCosts, type Cost, type Trip } from "@/plan";

const ME = "a-me";
const FRIEND = "b-friend";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" }; // 5 months

function cost(id: string, amount: number, extra: Partial<Cost> = {}): Cost {
  return {
    id,
    createdBy: ME,
    name: id,
    amount,
    categoryId: "stanovanje",
    sharing: "personal",
    recurrence: { kind: "monthly", startMonth: null, endMonth: null },
    ...extra,
  };
}

describe("a Cost without a name", () => {
  it("is called after its Category, and the name follows the Category", () => {
    const names: Record<string, string> = { namirnice: "Namirnice", stanovanje: "Stanovanje" };
    const [unnamed, named] = nameUnnamedCosts(
      [cost("a", 100, { name: "", named: false, categoryId: "namirnice" }), cost("Najam", 100)],
      (id) => names[id],
    );
    expect(unnamed).toMatchObject({ name: "Namirnice", named: false });
    expect(named).toMatchObject({ name: "Najam" });
  });
});

describe("the details of one Cost", () => {
  it("shows my part, how many months it counts and each Participant's Share", () => {
    const rent = cost("rent", 70000, {
      sharing: "shared",
      split: { mode: "percent", shares: [{ studentId: ME, value: 6000 }, { studentId: FRIEND, value: 4000 }] },
    });
    expect(costDetails({ ...stay, costs: [rent] }, ME, "rent")).toMatchObject({
      myAmount: 42000,
      months: ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01"],
      total: 5 * 42000,
      whole: 70000,
      shares: [
        { studentId: ME, amount: 42000 },
        { studentId: FRIEND, amount: 28000 },
      ],
      canEdit: true,
      canBin: true,
    });
  });

  it("lets a Participant edit a Shared Cost but only its creator bin it", () => {
    const rent = cost("rent", 70000, {
      createdBy: FRIEND,
      sharing: "shared",
      split: { mode: "equal", shares: [ME, FRIEND].map((studentId) => ({ studentId, value: null })) },
    });
    expect(costDetails({ ...stay, costs: [rent] }, ME, "rent")).toMatchObject({ canEdit: true, canBin: false });
  });

  it("counts a Per-person Trip Cost once for each Participant", () => {
    const trip: Trip = { id: "t", name: "Sevilla", startsOn: "2026-10-09", endsOn: "2026-10-11", createdBy: ME, participantIds: [ME, FRIEND] };
    const hostel = cost("hostel", 4000, { tripId: "t", sharing: "per-person", recurrence: { kind: "one-off", month: "" } });
    expect(costDetails({ ...stay, trips: [trip], costs: [hostel] }, ME, "hostel")).toMatchObject({
      myAmount: 4000,
      months: ["2026-10"],
      whole: 8000,
      trip: { name: "Sevilla" },
      shares: [
        { studentId: ME, amount: 4000 },
        { studentId: FRIEND, amount: 4000 },
      ],
    });
  });

  it("is null for a Cost I can't see or one in the Bin", () => {
    const theirs = cost("theirs", 100, { createdBy: FRIEND });
    const binned = cost("binned", 100, { deletedAt: "2026-12-01" });
    expect(costDetails({ ...stay, costs: [theirs, binned] }, ME, "theirs")).toBeNull();
    expect(costDetails({ ...stay, costs: [theirs, binned] }, ME, "binned")).toBeNull();
  });
});
