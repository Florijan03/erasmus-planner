# 10: Changing Trip Participants

**What to build:** A Participant adds a Student to an existing Trip, or a Student leaves it, and the Trip's Costs adjust automatically: Shared Costs are re-split, Per-person Costs follow the Participants, and a leaving Student's Personal Costs on the Trip go to their Bin. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 08 (Shared Trips), 09 (Bin for Costs and Trips)

**Status:** ready-for-agent

- [ ] The Trip creator can add Participants to a Trip, including turning a personal Trip into a shared one
- [ ] A Participant can leave a Trip, and the creator can remove a Participant
- [ ] On any change, the Trip's Shared Costs are re-split equally between the current Participants (tested)
- [ ] If a Shared Cost had a custom split, it is reset to equal and the Student is told about it (tested)
- [ ] Per-person Costs automatically apply to a new Participant and stop applying to a leaving one (tested)
- [ ] A leaving Participant's Personal Costs on the Trip go to their Bin (tested)
- [ ] Every Participant's totals update accordingly (tested)
