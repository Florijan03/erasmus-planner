-- Changing who is on a Trip, in one step that mirrors the Plan module's
-- changeTripParticipants: the creator adds and removes anyone but always
-- stays; anyone else may only leave. Every Shared Cost on the Trip is then
-- split equally between the new Participants, Per-person Costs follow them
-- (they are worked out from the Participants), and a leaving Participant's
-- Personal Costs on the Trip go to their Bin. Returns how many Shared Costs
-- had a custom split that was reset to equal.

create function public.change_trip_participants(trip uuid, participants uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.trips;
  me uuid := (select auth.uid());
  current_ids uuid[];
  next_ids uuid[] := array(select distinct unnest(participants));
  leaving uuid[];
  reset_count integer;
begin
  select * into t from public.trips where id = trip and deleted_at is null;
  if not found or not (select public.is_invited()) then
    raise exception 'not-allowed';
  end if;

  current_ids := array(select student_id from public.trip_participants where trip_id = trip);
  leaving := array(select unnest(current_ids) except select unnest(next_ids));

  if not (t.created_by = any (next_ids)) then
    raise exception 'creator-stays';
  end if;

  if t.created_by <> me then
    -- Anyone else may only take themselves off the Trip.
    if not (
      me = any (current_ids)
      and leaving = array[me]
      and next_ids <@ current_ids
    ) then
      raise exception 'not-allowed';
    end if;
  end if;

  -- Only Students of the Trip's Erasmus Stay can be on it.
  if exists (
    select 1 from unnest(next_ids) as n(id)
    where not exists (
      select 1 from public.stay_students ss where ss.stay_id = t.stay_id and ss.student_id = n.id
    )
  ) then
    raise exception 'not-in-stay';
  end if;

  delete from public.trip_participants where trip_id = trip and not (student_id = any (next_ids));
  insert into public.trip_participants (trip_id, student_id)
  select trip, n.id from unnest(next_ids) as n(id)
  on conflict do nothing;

  -- Shared Costs: back to an equal split between the new Participants.
  select count(*) into reset_count
  from public.costs
  where trip_id = trip and deleted_at is null and sharing = 'shared' and split_mode <> 'equal';

  update public.costs set split_mode = 'equal', updated_at = now()
  where trip_id = trip and deleted_at is null and sharing = 'shared';

  delete from public.cost_shares s
  using public.costs c
  where s.cost_id = c.id and c.trip_id = trip and c.deleted_at is null and c.sharing = 'shared';

  insert into public.cost_shares (cost_id, student_id, value)
  select c.id, n.id, null
  from public.costs c, unnest(next_ids) as n(id)
  where c.trip_id = trip and c.deleted_at is null and c.sharing = 'shared';

  -- A leaving Participant's Personal Costs go to their own Bin.
  update public.costs
  set deleted_at = now(), deleted_by = created_by, deleted_with = null
  where trip_id = trip and deleted_at is null and sharing = 'personal'
    and created_by = any (leaving);

  return reset_count;
end;
$$;

revoke all on function public.change_trip_participants(uuid, uuid[]) from public, anon;
grant execute on function public.change_trip_participants(uuid, uuid[]) to authenticated;
