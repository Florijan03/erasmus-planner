# 08: Shared Trips

**What to build:** A Student plans a Trip with other Students as Participants. Its Costs are Shared (the default), Per-person or Personal, and a Personal Cost can be marked Private. Participants see all its Costs except other people's Private Costs, can edit the Trip and its shared Costs, and only the creator deletes. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 06 (Shared Costs), 07 (Personal Trips)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [ ] A Student can create a Trip with chosen Participants from the Erasmus Stay
- [x] Costs on a shared Trip are Shared between all Trip Participants by default, using the Share rules from ticket 06
- [x] A Cost on a shared Trip can be a Per-person Cost: each Participant carries the full amount (tested: €30 food per person on a Trip of two adds €30 to each)
- [x] A Cost on a shared Trip can be a Personal Cost of one Participant, visible to all Participants (tested)
- [x] A Personal Cost on a shared Trip can be marked Private, so only its owner sees it (tested)
- [x] The Trip view and each Participant's numbers show only their part: their Shares, their Per-person amounts and their own Personal Costs (tested)
- [x] Any Participant can edit the Trip and its Shared and Per-person Costs; only the creator of a Trip or Cost can delete it (tested and enforced with Row Level Security)
- [x] Adding or removing Participants after creation is NOT part of this ticket (see ticket 10)
