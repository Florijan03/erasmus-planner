# 05: Personal and Shared Categories

**What to build:** A Student creates their own Personal Categories (visible only to them) and Shared Categories (visible to chosen other Students), and uses them for Costs. The Admin manages the Built-in Categories on the admin page, and "Ostalo" is protected. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 03 (Personal Costs and the Erasmus Stay overview)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [x] A Student can create a Personal Category, which only they see; two Students can each have their own Category with the same name without interfering (tested)
- [x] A Student can create a Shared Category for chosen other Students, which all of them see (tested)
- [x] The creator of a Personal or Shared Category can rename it; nobody else can (tested)
- [ ] Costs can be placed in Built-in, Personal or Shared Categories the Student can see
- [ ] The Admin can add, rename and delete Built-in Categories on the admin page
- [x] "Ostalo" can never be deleted (tested)
- [x] Row Level Security enforces Category visibility
- [x] Deleting Personal and Shared Categories is NOT part of this ticket (see ticket 11)
