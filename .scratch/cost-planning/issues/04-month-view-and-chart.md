# 04: Month view and chart

**What to build:** A Student opens any month of their Erasmus Stay and sees their Costs grouped by Category with totals. The overview gets a simple chart of the Student's monthly totals. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 03 (Personal Costs and the Erasmus Stay overview)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [ ] Tapping a month on the overview shows that month's details right below the oranges, on the same page (decided after first try-out: no separate page)
- [x] The Month view lists the Student's Costs in that month grouped by Category, with a total per Category and a total for the month, computed by the Plan module (tested)
- [x] Monthly Costs appear in every month they cover, and One-off Costs only in their month
- [ ] The overview shows a simple chart of monthly totals that is readable on a phone
- [x] Month and Category totals in the Month view match the overview's month total (tested)
- [ ] Built in the Naranča design: months as a row of oranges sized by their total (this is also the overview chart), Categories with orange proportion bars
