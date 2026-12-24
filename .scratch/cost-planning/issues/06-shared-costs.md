# 06: Shared Costs

**What to build:** A Student marks a Cost as shared with chosen other Students. It's split 50/50 by default, or by percentage or amount, and each Participant's numbers include only their Share. Participants can edit it, but only the creator can delete it. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 03 (Personal Costs and the Erasmus Stay overview), 05 (Personal and Shared Categories)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [ ] A Cost (Monthly or One-off) can be marked Shared with chosen Participants from the Erasmus Stay
- [x] Shares are equal by default (tested: €90 between two Students gives €45 each)
- [x] Shares can be set by percentage, which must add up to 100 (tested: €700 at 60/40 gives €420/€280)
- [x] Shares can be set by amount, which must add up to the total
- [x] When the total of a Cost with an amount split changes, Shares are redistributed in the same proportion (tested: €420/€280 becomes €450/€300 at €750)
- [x] A leftover cent is assigned consistently so Shares always add up exactly to the total (tested: €100 split three ways)
- [x] Each Participant's overview and Month view include only their Share (tested)
- [ ] A Participant sees the other Participants and their Shares on the Cost
- [x] Any Participant can edit a Shared Cost; only the creator can delete it (tested and enforced with Row Level Security)
- [x] A Shared Cost can only be placed in a Category that all its Participants can see (tested)
