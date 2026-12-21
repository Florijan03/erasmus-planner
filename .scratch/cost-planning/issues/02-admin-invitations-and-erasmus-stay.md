# 02: Admin page: invitations and Erasmus Stay

**What to build:** The Admin has a page where they invite and remove Students by email and create an Erasmus Stay (city, arrival date, departure date) with its Students. A Student who belongs to an Erasmus Stay sees it on their overview with the months worked out from its dates. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 01 (Project skeleton and invite-only sign-in)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [ ] Only the Admin can open the admin page; other Students can't reach it
- [ ] The Admin can add and remove invited emails, and a removed email can no longer sign in
- [ ] The Admin can create an Erasmus Stay with a city label, arrival date and departure date, and edit them later
- [ ] The Admin can add Students to and remove Students from an Erasmus Stay
- [x] The data model allows several Erasmus Stays
- [x] The Plan module works out the months of an Erasmus Stay from its dates, and a partial month counts as a full month (tested: 2 Sep–20 Jan gives Sep, Oct, Nov, Dec, Jan)
- [ ] A Student sees their Erasmus Stay (city, dates, list of months) on the overview
- [x] Row Level Security: Students can only read Erasmus Stays they belong to; only the Admin can write them
