# 09: Bin for Costs and Trips

**What to build:** Deleting a Cost or a Trip moves it to the Bin instead of erasing it. From the Bin, a Student can restore it or delete it permanently. Shared things appear in the Bin of every Participant, and the Admin sees everyone's Bin. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 08 (Shared Trips)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [x] Deleting a Cost or a Trip is a soft delete that records who deleted it and when; deleted things no longer count in any totals (tested)
- [x] Deleting a Trip also moves its Costs to the Bin, recording that they were deleted with the Trip
- [x] A Bin screen lists what the Student can see there: what they deleted, plus shared Costs and Trips they take part in (tested)
- [ ] The Admin can see every Student's Bin
- [x] Restoring a Cost or a Trip brings it back, and restoring a Trip brings back the Costs deleted with it (tested)
- [x] A single Cost of a Trip that is in the Bin can't be restored on its own; the app offers to restore the whole Trip (tested)
- [x] A Student can permanently delete something from the Bin; nothing is removed automatically
- [x] The deletion rules stay the same: only the creator can delete (tested)
- [ ] The Bin screen is reached from the ≡ menu (Koš), not the main navigation
