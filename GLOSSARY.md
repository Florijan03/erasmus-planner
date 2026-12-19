# Erasmus Planer

A tool for students to plan the costs of their time abroad on an Erasmus exchange.

Each term lists its Croatian interface label under _UI_.

## Language

### People and periods

**Student**:
A person invited to use the app, who plans Costs for an Erasmus Stay.
_UI_: Student
_Avoid_: User, member, account

**Admin**:
The Student who invites other Students and manages Erasmus Stays.
_UI_: Administrator
_Avoid_: Owner, moderator, superuser

**Erasmus Stay**:
The whole period, from arrival to departure, that one or more Students spend together abroad in one host city on an Erasmus exchange.
_UI_: Erasmus boravak
_Avoid_: Exchange, mobility, trip, stay abroad

**Trip**:
A journey away from the host city during an Erasmus Stay, with its own dates and its own Costs. A Trip belongs to one Student or is shared by several.
_UI_: Putovanje
_Avoid_: Excursion, travel, Erasmus Stay

### Costs

**Cost**:
A named amount of money a Student plans to spend, in one Category.
_UI_: Trošak
_Avoid_: Expense, spending, item, planned cost

**Monthly Cost**:
A Cost that repeats every month, by default for the whole Erasmus Stay, or between a chosen start and end month.
_UI_: Mjesečni trošak
_Avoid_: Recurring cost, subscription

**One-off Cost**:
A Cost paid once, in one month. Every Cost on a Trip is a One-off Cost.
_UI_: Jednokratni trošak
_Avoid_: Single cost, one-time payment

**Category**:
What a Cost is for, such as Housing, Food or Transport. A Shared Cost may only be in a Category that all its Participants can see.
_UI_: Kategorija
_Avoid_: Type, group, tag

**Built-in Category**:
A Category from the starting set, which every Student can see and only the Admin manages. "Ostalo" is the built-in fallback and can never be deleted.
_UI_: Ugrađena kategorija
_Avoid_: Default category, system category

**Personal Category**:
A Category created by one Student and visible only to that Student.
_UI_: Osobna kategorija
_Avoid_: Custom category, private category

**Shared Category**:
A Category created by one Student for chosen other Students, visible to all of them.
_UI_: Zajednička kategorija
_Avoid_: Group category, common category

**Bin**:
Where deleted Costs, Trips and Categories wait until they are restored or permanently deleted. Something shared can be restored by any of its Participants.
_UI_: Koš
_Avoid_: Trash, history, archive, recycle bin

### Sharing

**Personal Cost**:
A Cost that belongs to one Student only. On a shared Trip, the other Participants can see it unless it is a Private Cost.
_UI_: Osobni trošak
_Avoid_: Individual cost

**Private Cost**:
A Personal Cost on a shared Trip that only its owner can see.
_UI_: Privatni trošak
_Avoid_: Hidden cost, secret cost

**Shared Cost**:
A Cost whose total is split between two or more Participants, each of whom carries a Share of it.
_UI_: Zajednički trošak
_Avoid_: Joint cost, group cost, split cost

**Per-person Cost**:
A Cost on a Trip whose amount applies to each Participant of the Trip, so every Participant carries the full amount.
_UI_: Trošak po osobi
_Avoid_: Individual cost, multiplied cost

**Participant**:
A Student who takes part in a Shared Cost or a shared Trip.
_UI_: Sudionik
_Avoid_: Member, sharer

**Share**:
The part of a Shared Cost carried by one Participant, equal by default, or set by percentage or amount.
_UI_: Udio
_Avoid_: Portion, split, part
