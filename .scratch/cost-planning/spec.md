# Spec: Cost planning for an Erasmus Stay

Status: ready-for-agent

## Problem Statement

I'm going on an Erasmus exchange in Valencia with a friend, and I have no clear picture of how much money the whole Erasmus Stay will cost or how that cost spreads across the months. The costs are a mix of things that repeat every month (rent, groceries, phone), things paid once (deposit, flat supplies), and Trips we take during the stay, each with its own costs (accommodation, food, drinks, tickets). Some of these I pay alone, some we share, and on Trips some are counted per person. Spreadsheets get messy fast, don't handle shared costs well, are hard to use on a phone, and don't give each of us a clear view of our own part.

## Solution

A private, mobile-friendly web app (usable from the iPhone home screen and on desktop, with a Croatian interface) where invited Students sign in with Google and plan the Costs of their shared Erasmus Stay. Each Student builds a plan from Monthly Costs and One-off Costs in Categories, plans personal or shared Trips with their own Costs, and shares Costs with other Students (50/50 by default, or by percentage or amount). The app always shows the viewing Student *their own numbers*: the total for the whole Erasmus Stay, the total per month, a breakdown of each month by Category with Trips as their own row, and a breakdown of each Trip. Deleted things go to a Bin so they can be restored. The Admin manages invitations, Erasmus Stays and Built-in Categories on an admin page. The app has a Valencia-inspired look, the Naranča design: Valencian oranges, cream and leaf green.

## User Stories

### Access and accounts

1. As the Admin, I want to invite a Student by their email address, so that only people I choose can use the app.
2. As the Admin, I want to remove an invited email, so that someone who should no longer have access can't sign in.
3. As an invited Student, I want to sign in with my Google account, so that I don't need to remember another password.
4. As a person whose email hasn't been invited, I want to be clearly refused at sign-in, so that I understand the app is private.
5. As a Student, I want to stay signed in on my phone, so that I can open the app from my home screen without signing in every time.
6. As a Student, I want to add the app to my iPhone home screen, so that it feels like a regular app.
7. As a Student, I want to use the app on my desktop browser too, so that I can plan comfortably on a larger screen.
8. As a Student, I want the whole interface in Croatian, so that it's natural for me and my friends to use.
9. As a Student, I want amounts shown in Croatian format with the euro sign (1.234,56 €), so that numbers read naturally.

### Erasmus Stay (Admin)

10. As the Admin, I want to create an Erasmus Stay with a host city, an arrival date and a departure date, so that plans have a time frame.
11. As the Admin, I want to add Students to an Erasmus Stay, so that they can plan Costs within it.
12. As the Admin, I want to remove a Student from an Erasmus Stay, so that the list of Students stays accurate.
13. As the Admin, I want to change the dates of an Erasmus Stay, so that the plan follows real changes to our exchange.
14. As a Student, I want the months of the plan to follow automatically from the arrival and departure dates, so that I don't have to set them up by hand.
15. As a Student, I want a month in which the stay is only partly spent to count as a full month, so that my plan is on the safe side.
16. As a Student, I want Costs that fall outside the Erasmus Stay after its dates change to be kept, marked as "outside the stay" and left out of the totals, so that nothing is silently lost and I can fix them.

### Costs

17. As a Student, I want to add a Monthly Cost with a name, an amount and a Category, so that I can plan things like rent and groceries.
18. As a Student, I want a Monthly Cost to apply to the whole Erasmus Stay by default, so that common costs are quick to enter.
19. As a Student, I want to give a Monthly Cost a start month and an end month, so that I can plan things like a gym membership for only part of the stay.
20. As a Student, I want to add a One-off Cost with a name, an amount, a Category and a month, so that I can plan things like the deposit or a flight.
21. As a Student, I want to add an optional note to a Cost, so that I can remember details.
22. As a Student, I want to edit a Cost I created, so that I can update my plan as I learn more.
23. As a Student, I want to delete a Cost I created, so that I can remove things I no longer plan to pay.
24. As a Student, I want amounts entered and shown in euros only, so that the plan stays simple.

### Shared Costs

25. As a Student, I want to mark a Cost as shared with chosen other Students, so that we can plan costs we pay together (a jointly rented flat, flat supplies).
26. As a Student, I want a Shared Cost to be split equally between its Participants by default, so that the common case needs no extra input.
27. As a Student, I want to set custom Shares by percentage, so that we can split unevenly (60/40 for the bigger room).
28. As a Student, I want to set custom Shares by amount, so that I can enter exact numbers when that's easier.
29. As a Student, I want to be prevented from saving Shares that don't add up to 100% (or to the total amount), so that the plan stays consistent.
30. As a Student, I want Shares set by amount to be redistributed in the same proportion when the total of the Cost changes, so that the split stays sensible without retyping.
31. As a Participant, I want to see the other Participants of a Shared Cost and their Shares, so that I know how it's split.
32. As a Participant, I want to edit a Shared Cost even if I didn't create it, so that either of us can keep it up to date.
33. As a Participant who isn't the creator, I want to be unable to delete a Shared Cost, so that only the person who added it can remove it.
34. As a Student, I want only my Share of a Shared Cost to count in my numbers, so that my plan reflects what I actually pay.

### Categories

35. As a Student, I want a built-in starting set of Categories for the Erasmus Stay (Stanovanje, Namirnice, Jelo vani, Prijevoz, Mobitel i internet, Izlasci, Stvari za stan, Zdravlje i osiguranje, Studij, Ostalo), so that I can start planning right away.
36. As a Student, I want a built-in starting set of Categories for Trips (Prijevoz, Smještaj, Hrana, Piće, Ulaznice i aktivnosti, Ostalo), so that planning a Trip is quick.
37. As a Student, I want to create a Personal Category that only I can see, so that I can organise my plan my own way.
38. As a Student, I want my Personal Category to be independent of another Student's Category with the same name, so that our plans don't interfere.
39. As a Student, I want to create a Shared Category for chosen other Students, so that we can group the Costs we plan together.
40. As a Student, I want a Shared Cost to only be placeable in a Category all its Participants can see, so that nobody ends up with a Cost in a Category they can't see.
41. As the creator of a Personal or Shared Category, I want to rename it, so that I can fix or improve its name.
42. As the creator of a Category, I want to delete it together with its Costs, so that I can clean up my plan in one step.
43. As a Student, I want the deleted Category and its Costs to go to the Bin, so that I can bring them back if I change my mind.
44. As a Participant of a Shared Category that someone else deleted, I want to see it in my Bin and be able to restore it, so that shared planning isn't lost by one person's mistake.
45. As the Admin, I want to manage the Built-in Categories (add, rename, delete), so that the starting set fits our needs.
46. As a Student, I want the "Ostalo" Category to never be deletable, so that there is always a fallback Category.

### Trips

47. As a Student, I want to create a Trip with a name and dates during the Erasmus Stay, so that I can plan its costs separately.
48. As a Student, I want to create a Trip just for myself, so that I can plan solo travel.
49. As a Student, I want to create a shared Trip with chosen other Students as Participants, so that one of us can plan it for both.
50. As a Student, I want every Cost on a Trip to be a One-off Cost, so that each Trip is planned on its own.
51. As a Student, I want a Trip's Costs to count in the month the Trip starts, so that months are clear even when a Trip crosses a month boundary.
52. As a Participant of a shared Trip, I want to add a Shared Cost whose total is split between the Participants (accommodation), so that costs we pay together are divided.
53. As a Participant of a shared Trip, I want to add a Per-person Cost whose amount applies to each Participant (food €30 per person), so that one person can plan for everyone without doing arithmetic.
54. As a Participant of a shared Trip, I want to add a Personal Cost that only I carry (my museum ticket), so that individual extras are tracked too.
55. As a Participant of a shared Trip, I want Costs on it to be Shared by default, so that the common case is quick.
56. As a Participant of a shared Trip, I want to see all its Costs, including other Participants' Personal Costs, so that we plan the Trip together openly.
57. As a Participant of a shared Trip, I want to mark my Personal Cost as a Private Cost, so that the others can't see it.
58. As a Participant of a shared Trip, I want to edit the Trip and its shared Costs even if I didn't create them, so that we can both plan.
59. As a Participant who isn't the creator, I want to be unable to delete the Trip, so that only its creator can remove it.
60. As the creator of a Trip, I want to add a Participant later, so that a friend can join plans already made.
61. As a Participant, I want Shared Costs on a Trip to be re-split equally when Participants change, and to be told if a custom split was reset, so that I know the numbers changed.
62. As a Participant, I want Per-person Costs to include a new Participant automatically, so that I don't have to re-enter them.
63. As a Student who leaves a Trip, I want my Personal Costs on it to go to my Bin, so that they no longer count but aren't lost.
64. As a Student, I want to delete a Trip I created, together with its Costs, so that I can remove plans that fell through.

### Views (always my numbers)

65. As a Student, I want an Erasmus Stay overview showing the total I need for the whole stay, so that I know how much money to prepare.
66. As a Student, I want the overview to show my total for each month, so that I can see which months are expensive.
67. As a Student, I want a simple chart of my monthly totals, so that I can see the shape of my spending at a glance.
68. As a Student, I want to open a month and see my Costs grouped by Category with totals, so that I understand where the money goes.
69. As a Student, I want the month view to show Trips as their own row ("Putovanja"), so that Trips don't get mixed up with daily living costs.
70. As a Student, I want to open a Trip and see its Costs by Category, its total and my part of it, so that I can judge whether the Trip is affordable.
71. As a Student, I want my numbers to include my Personal Costs, my Shares of Shared Costs and my Per-person Costs, so that they show exactly what I'll pay.
72. As a Student, I want my numbers to never include another Student's Personal Costs, so that my plan isn't inflated.
73. As a Student, I want to see only my own plan and the shared things I take part in, so that other Students' Personal Costs outside shared Trips stay private.

### Bin

74. As a Student, I want everything I delete (Costs, Trips, Categories) to go to my Bin, so that I can undo mistakes.
75. As a Student, I want to restore something from the Bin, so that it comes back to my plan.
76. As a Student, I want to permanently delete something from the Bin, so that I can clean it up for good.
77. As a Student, I want things to stay in the Bin until I remove them, so that nothing disappears on its own.
78. As a Participant, I want deleted shared things I take part in to appear in my Bin too, so that either of us can restore them.
79. As a Student, I want a restored Cost whose Category no longer exists to land in "Ostalo", so that restoring always works.
80. As a Student, I want to be offered to restore the whole Trip when I try to restore one of its Costs while the Trip is in the Bin, so that a Trip's Costs are never left without their Trip.
81. As a Student, I want restoring a Category or a Trip to bring back the Costs deleted with it, so that one action fully undoes the deletion.
82. As the Admin, I want to see every Student's Bin, so that I can help recover things.

### Design

83. As a Student, I want the Bin, Categories and Sign out in a secondary ≡ menu, so that the main screens stay about my plan.
84. As a Student, I want the app to feel like Valencia (the Naranča design: the total inside a big orange, months as oranges sized by their total), so that planning is pleasant rather than a spreadsheet.

## Implementation Decisions

- **Stack**: Next.js (TypeScript, App Router) hosted on Vercel, with Supabase for Postgres, authentication and Row Level Security. The app is an installable PWA (web app manifest, home-screen icon), designed mobile-first for iPhone Safari and responsive for desktop.
- **Authentication**: Supabase Auth with Google as the only provider. An **invited-emails list** managed by the Admin controls access: after the Google sign-in, an email not on the list is refused and gets no session. Sign in with Apple is deliberately excluded because it needs a paid Apple Developer membership. There is exactly one Admin, marked on their Student record.
- **Language and formatting**: the interface uses Croatian labels taken from the `_UI_` entries in `GLOSSARY.md`, and `GLOSSARY.md` vocabulary is used everywhere in code (English identifiers). Money is formatted with `hr-HR` locale and EUR. Money is stored as integer **cents** to avoid floating-point rounding. When a Share split leaves a remainder of a cent, it is assigned deterministically (for example, to the first Participant in a stable order) so totals always add up exactly.
- **Data model (conceptual)**:
  - **Student**: identity, email, is-admin flag.
  - **Invited email**: the access list.
  - **Erasmus Stay**: city label, arrival date, departure date, and Students (many-to-many). The model supports several Erasmus Stays, even though only one exists now. The city is a plain label; no city reference data.
  - **Category**: name, kind (Built-in / Personal / Shared), owner (for Personal and Shared), Participants (for Shared), and scope (Erasmus Stay or Trip, for the built-in starting sets). "Ostalo" is a protected Built-in Category.
  - **Trip**: Erasmus Stay, name, start date, end date, creator, Participants.
  - **Cost**: Erasmus Stay, optional Trip, name, amount, Category, note, creator, recurrence (Monthly with optional start and end month, or One-off with a month), sharing kind (Personal / Shared / Per-person), private flag (meaningful only for a Personal Cost on a shared Trip), and Shares.
  - **Share**: Cost, Participant, and the split mode (equal / percentage / amount) with its value.
  - **Deletion** is soft: deleted records carry who deleted them and when, and a deletion of a Category or Trip records which Costs were deleted *with* it, so restoring brings back exactly those Costs.
- **Domain module "Plan" (the core, pure TypeScript, no I/O)**. Everything below is computed here, and the UI and database layers only call it:
  - *Calculation*: given an Erasmus Stay, its Costs, Trips, Categories and the viewing Student, it produces the viewer's numbers for the three views. The overview gives the total plus a total per month. The month view gives totals by Category plus a Trips row. The Trip view gives the Trip's Costs by Category, its total and the viewer's part.
  - *Month resolution*: the months of an Erasmus Stay follow from its dates, and a partial month counts as a full month. A Monthly Cost covers its start-to-end month range, clipped to the stay. A Trip's Costs fall in the Trip's start month. Costs outside the stay are excluded from totals and flagged.
  - *Viewer's amount of a Cost*: Personal means the full amount for the owner and nothing for anyone else. Shared means the viewer's Share. Per-person means the full amount for each Trip Participant.
  - *Shares*: an equal split by default. Percentage splits must add up to 100. Amount splits must add up to the total, and are redistributed proportionally when the total changes. When Trip Participants change, the module re-splits Shared Costs equally (reporting that a custom split was reset), extends Per-person Costs to everyone, and moves a leaving Participant's Personal Trip Costs to their Bin.
  - *Visibility and permissions*: whether a given Student can see, edit, delete or restore each Cost, Trip and Category:
    - Personal Costs outside shared Trips are visible only to their owner. On a shared Trip, every Cost is visible to all Participants except Private Costs. Shared Costs are visible to their Participants.
    - Any Participant can edit, and only the creator can delete.
    - Built-in Categories are visible to everyone and managed only by the Admin. Personal Categories are visible only to their owner, and Shared Categories only to their Participants. A Shared Cost's Category must be visible to all its Participants.
    - A Bin item is visible to whoever deleted it, to every Participant of a shared item, and to the Admin.
  - *Deletion and restore*: deleting a Category or Trip sends it and its Costs to the Bin. Restoring a Cost whose Category was permanently deleted moves it to "Ostalo". A single Cost of a binned Trip can't be restored on its own: the operation reports that the whole Trip must be restored. Permanent deletion is explicit only, with no automatic expiry.
- **Persistence layer**: a thin repository layer loads and saves the model through Supabase. **Row Level Security policies mirror the Plan module's visibility and permission rules**, so a Student can't read or change data they're not allowed to, even by calling Supabase directly. The Plan module is the source of truth for the rules, and RLS repeats them as defence.
- **Design: Naranča, in its Azulejo version** (chosen 2026-12-24 from four variants: Naranča, Azulejo, Huerta, Mercado). The oranges, cream and fonts stay; the blue of Valencian tiles is the colour for actions and headings, a band of tiles runs along the top of each screen and under the row of months, and green is only the leaf on an orange.
- **Design: Naranča only.** The app is built in one design, Naranča, from the prototype `prototypes/ui-screens.prototype.html` (variant C):
  - "València" in DM Serif Display, with the total written inside a large orange.
  - Months are a row of equal oranges with their totals under them; no month is chosen when the overview opens, and the one the Student taps becomes the big orange with a leaf (changed 2026-12-24 after the first try-outs: a bigger first orange read as "selected").
  - Categories have thin orange proportion bars, and Trips are cards with a green edge.
  - DM Sans for text, with cream, orange and leaf green as the colours, plus dark mode.
  - Colours and fonts are defined as tokens.
  - The Bin, Categories and Sign out live in a ≡ menu, never in the main navigation.
- **Screens**: the Erasmus Stay overview (with a monthly chart), the Month view, the Trip view, add and edit forms for Costs (with recurrence and sharing), Trips (with Participants), and Personal and Shared Categories, the Bin, and the Admin page (invited emails, Erasmus Stays and their Students and dates, Built-in Categories).

## Testing Decisions

- **One seam: the Plan domain module.** All tests go through its public interface: build an in-memory Erasmus Stay with Students, Categories, Trips and Costs, call the calculation, permission or operation functions, and assert on the results. Tests don't reach into internal helpers, the database or the UI.
- A good test describes a **concrete scenario in domain language** and checks only externally visible results: "Shared rent €700 split 60/40 shows €420 per month in my overview", "a gym Monthly Cost from October to December appears only in those months", "a partial month counts as a full month", "a Per-person food Cost on a shared Trip of two Students adds €30 to each of them", "my friend's Private Cost on our Trip isn't visible to me and doesn't change my totals", "a non-creator Participant can edit but not delete a Shared Cost", "deleting a Shared Category bins its Costs and both Participants can restore them", "restoring a Cost whose Category was permanently deleted puts it in Ostalo", "Costs outside a shortened stay are flagged and excluded from totals", "an amount split of €420/€280 becomes €450/€300 when the total becomes €750", "cent remainders are assigned so Shares always sum to the total".
- Tests are written test-first (red-green-refactor) for each rule above, with a test runner such as Vitest.
- **Not tested automatically for now**: the Supabase repository layer, RLS policies, Google sign-in with the invited-emails list, and the Next.js screens. These are checked by hand. RLS tests against a local Supabase are a possible later second seam.
- **Prior art**: none. This is a new codebase, and the Plan module tests set the pattern.

## Out of Scope

- Money coming in: the Erasmus grant, savings, family help, jobs, or a balance of costs against funding.
- Recording actual spending (Expenses) or comparing the plan with what was actually spent.
- Tracking who paid and who owes whom, or settling up between Students.
- Reference prices or cost suggestions for Valencia or other cities; city or country data beyond a label.
- Multiple currencies.
- Sign in with Apple, email codes, passwords or public sign-up.
- Viewing another Student's full plan, or a group total for all Students.
- Per-person Costs outside Trips.
- Prorating partial months by days.
- Automatic emptying of the Bin.
- An English (or any other non-Croatian) interface.
- A native iOS or Android app.
- Choosing between several designs. Two alternative designs (Časopis and Tenda) are kept in the prototype for later.
- Automated tests of the database, authentication or UI.

## Further Notes

- The vocabulary is defined in `GLOSSARY.md`, including the Croatian interface label for every term. Keep the code, the interface and this spec consistent with it.
- The first real use is one Erasmus Stay in Valencia for two Students. The model deliberately allows several Erasmus Stays and more Students so that opening the app to other students later doesn't need a redesign.
- Two alternative designs, Časopis (azulejo tiles, magazine style) and Tenda (striped shop awning, price tags), are kept as variants A and B in `prototypes/ui-screens.prototype.html`, together with an idea for a design picker in Settings.
- Things likely to be added later: funding and balance, recording actual Expenses against the plan, city reference prices, an English interface.
