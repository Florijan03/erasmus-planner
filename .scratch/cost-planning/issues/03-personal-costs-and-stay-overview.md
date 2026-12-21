# 03: Personal Costs and the Erasmus Stay overview

**What to build:** A Student adds Monthly Costs and One-off Costs to their plan, in Built-in Categories, and sees on the overview the total they need for the whole Erasmus Stay and their total for each month. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 02 (Admin page: invitations and Erasmus Stay)

**Status:** ready-for-human (built; the screens still need a try-out on the live app)

- [x] Built-in Categories for the Erasmus Stay are seeded: Stanovanje, Namirnice, Jelo vani, Prijevoz, Mobitel i internet, Izlasci, Stvari za stan, Zdravlje i osiguranje, Studij, Ostalo
- [ ] A Student can add a Monthly Cost (name, amount, Category, optional note) that applies to the whole Erasmus Stay by default
- [x] A Monthly Cost can have a start month and an end month (tested: a gym Cost from October to December appears only in those months)
- [ ] A Student can add a One-off Cost (name, amount, Category, month, optional note)
- [ ] A Student can edit and delete Costs they created (a plain delete for now; the Bin comes in ticket 09)
- [x] Amounts are stored as integer cents and shown in `hr-HR` euro format
- [x] The overview shows the Student's total for the whole Erasmus Stay and their total per month, computed by the Plan module (tested)
- [x] A Personal Cost is visible only to its owner and never counts in another Student's numbers (tested in the Plan module and enforced with Row Level Security)
- [ ] The Cost form is comfortable to use on an iPhone screen
- [ ] Built in the Naranča design (prototype `prototypes/ui-screens.prototype.html`, variant C): "València" title, the total inside a large orange
- [ ] A ≡ menu holds Kategorije, Koš and Odjava (Koš does nothing until ticket 09); none of them are in the main navigation
