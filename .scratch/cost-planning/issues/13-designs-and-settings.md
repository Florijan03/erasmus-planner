# 13: Designs and the Settings screen (parked)

**Parked:** the owner decided to build the app in the Naranča design only, to keep the work simpler (tickets 01, 03 and 04 cover it). Časopis, Tenda and the Settings design picker are kept in the prototype for later. If a design choice comes back, reopen this ticket.

**What to build (if reopened):** A Student opens Settings (Postavke) from the secondary menu and chooses one of three Designs (Časopis, Tenda or Naranča), each shown with a small preview. The whole app switches immediately, and the choice is saved to their account, so it's the same on every device. New Students get Časopis. The Bin, Categories, Settings and Sign out live in this secondary menu, never in the main navigation. See spec: `.scratch/cost-planning/spec.md` (Designs).

**Prototype (primary source):** `prototypes/ui-screens.prototype.html`. Open it in a browser; Postavke in the footer (Časopis, Tenda) or the ≡ menu (Naranča) shows the Design picker. **Verdict:** after four rounds, the owner kept Časopis, Tenda and Naranča and rejected the ticket, towers, poster and metro directions. They asked for a Valencia/Spain feel that is simple and doesn't look AI-generated, and for the Bin to stay out of the main navigation. The prototype is throwaway: rebuild it properly, don't copy it.

**Blocked by:** 04 (Month view and chart). No other ticket depends on this one.

**Status:** wontfix

- [ ] Each Design defines its own colour and typography tokens, with dark mode
- [ ] Časopis: a strip of azulejo tiles, a large italic serif title, month bars that select the month, Costs listed like a menu, Trips as postcards
- [ ] Tenda: a striped awning with a scalloped edge, a shop-sign title, the total on a price tag, months as tiles, amounts in price bubbles
- [ ] Naranča: the total inside a large orange, months as oranges sized by their total, Categories with orange proportion bars
- [ ] The Erasmus Stay overview and the Month view (from tickets 03 and 04) work in all three Designs
- [ ] The secondary menu (a footer in Časopis and Tenda, ≡ in Naranča) holds Kategorije, Koš, Postavke and Odjava; Koš is not in the main navigation
- [ ] Settings shows the three Designs with previews; choosing one applies it immediately
- [ ] The choice is saved on the Student's record and restored on any device; the default is Časopis
- [ ] Shared logic and data stay in one place: only tokens and the Design-specific parts (header, month picker, Category list styling, Trip card) differ per Design
