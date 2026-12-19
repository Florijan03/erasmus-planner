# 12: Costs outside the Erasmus Stay

**What to build:** When the Admin changes the dates of an Erasmus Stay, Costs that now fall outside the stay are kept but marked "outside the stay" and left out of the totals, so the Student can fix or delete them. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** 03 (Personal Costs and the Erasmus Stay overview)

**Status:** ready-for-agent

- [ ] A One-off Cost in a month outside the Erasmus Stay is excluded from totals and flagged (tested)
- [ ] A Monthly Cost that runs past the stay only counts the months inside the stay; if none of its months fall inside the stay, it is flagged (tested: the stay shortened from June to May, with a Cost running until June)
- [ ] Flagged Costs are shown to their owner with a clear Croatian "izvan boravka" (outside the stay) marker, and can be edited or deleted
- [ ] Nothing is deleted automatically when dates change
- [ ] Extending the stay's dates again makes previously flagged Costs count again (tested)
