# 11: Deleting Categories

**What to build:** The creator of a Personal or Shared Category deletes it, and the Category and all its Costs go to the Bin. Participants of a Shared Category can restore it from their own Bin. A Cost restored after its Category was permanently deleted goes to "Ostalo". See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 05 (Personal and Shared Categories), 09 (Bin for Costs and Trips)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [x] Only the creator can delete a Personal or Shared Category (tested); only the Admin can delete a Built-in Category, and never "Ostalo"
- [x] Deleting a Category moves it and all its Costs to the Bin, recording that they were deleted together (tested)
- [x] Deleting a Personal Category never touches another Student's Category with the same name (tested)
- [x] Deleting a Shared Category moves all its Costs to the Bin, including other Participants' Costs in it, and every Participant can see it in their Bin and restore it (tested)
- [x] Restoring a Category brings back the Costs deleted with it (tested)
- [x] Restoring a Cost whose Category was permanently deleted puts it in "Ostalo" (tested)
