-- A Category's owner may now turn it from Shared back into Personal (by
-- sharing it with nobody) and from Personal into Shared. The update policy
-- already limits changes to the owner, and the table's check keeps an owned
-- Category from becoming Built-in.
grant update (kind) on public.categories to authenticated;
