-- Run once per dedicated project. Create the email-confirmed administrator
-- in Auth and insert (user_id, environment) into campus_admins as a DB owner.
-- The web app is deliberately never given a service-role key.
begin;

create table public.campus_admins (
  user_id uuid not null references auth.users(id) on delete restrict,
  environment text primary key check (environment in ('development','preview','production')),
  unique (user_id, environment)
);

create table public.campus_catalog_drafts (
  environment text primary key,
  owner_id uuid not null,
  revision integer not null default 1 check (revision > 0),
  draft jsonb not null check (
    jsonb_typeof(draft) = 'object' and
    draft ?& array['categories','sites'] and
    jsonb_typeof(draft->'categories') = 'array' and
    jsonb_typeof(draft->'sites') = 'array' and
    octet_length(draft::text) <= 900000
  ),
  foreign key (owner_id, environment)
    references public.campus_admins(user_id, environment) on update cascade on delete restrict
);

alter table public.campus_admins enable row level security;
alter table public.campus_catalog_drafts enable row level security;
revoke all on public.campus_admins, public.campus_catalog_drafts from public, anon, authenticated;
grant select on public.campus_admins to authenticated;
grant select, insert (environment, owner_id, draft), update (draft)
  on public.campus_catalog_drafts to authenticated;

create policy read_own_admin_entry on public.campus_admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy manage_own_draft on public.campus_catalog_drafts for all to authenticated
  using (owner_id = (select auth.uid()) and environment in (
    select a.environment from public.campus_admins a where a.user_id = (select auth.uid())
  ))
  with check (owner_id = (select auth.uid()) and environment in (
    select a.environment from public.campus_admins a where a.user_id = (select auth.uid())
  ));

-- No client may assign a revision. Concurrent updates from the editor use
-- WHERE revision = <observed revision>; the losing update affects zero rows.
create function public.campus_bump_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
revoke all on function public.campus_bump_revision() from public, anon, authenticated;
create trigger bump_catalog_revision before update on public.campus_catalog_drafts
  for each row execute function public.campus_bump_revision();

commit;
