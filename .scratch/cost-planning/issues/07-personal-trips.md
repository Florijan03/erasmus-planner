# 07: Personal Trips

**What to build:** A Student plans a Trip for themselves: name, dates within the Erasmus Stay, and One-off Costs in Trip Categories. They see a Trip view with totals, and the Trip's Costs count in the month the Trip starts, shown as a "Putovanja" row in the Month view. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 04 (Month view and chart)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [x] Built-in Trip Categories are seeded: Prijevoz, Smještaj, Hrana, Piće, Ulaznice i aktivnosti, Ostalo
- [ ] A Student can create, edit and delete a Trip (name, start date, end date) within the Erasmus Stay dates
- [ ] A Student can add One-off Costs to a Trip in Trip Categories; Trip Costs have no recurrence
- [x] The Trip view shows the Trip's Costs by Category and its total (tested)
- [x] A Trip's Costs count in the month the Trip starts, even if it ends in the next month (tested)
- [x] The Month view shows Trips as their own "Putovanja" row, separate from the Erasmus Stay Categories, and the overview totals include them (tested)
- [x] A personal Trip and its Costs are visible only to its owner (Row Level Security)
