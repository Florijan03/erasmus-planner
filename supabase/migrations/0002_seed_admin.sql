-- The first Admin. Their Google account must use this email.
insert into public.invited_emails (email, is_admin)
values ('fstankir03@gmail.com', true)
on conflict (email) do update set is_admin = true;
