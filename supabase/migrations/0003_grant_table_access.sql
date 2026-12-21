-- This project doesn't grant table access to API roles by default, so every
-- table needs explicit grants. Row Level Security still decides which rows
-- each Student can see or change.

grant select on public.students to authenticated;
grant select, insert, update, delete on public.invited_emails to authenticated;
