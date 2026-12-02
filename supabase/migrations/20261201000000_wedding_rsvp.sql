-- Wedding Planner: guests answer the invitation on the couple's wedding website (/w/<code>).
-- Anyone holding the website link can send an RSVP through submit_rsvp(); only the planner who published the
-- website (the owner of the share) can read or delete the answers.
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  share_code text not null references public.shares (code) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '' check (char_length(phone) <= 30),
  pax int not null default 1 check (pax between 1 and 30),
  meal text not null default 'veg' check (meal in ('veg', 'jain', 'non-veg')),
  answers jsonb not null default '{}'::jsonb, -- function id → 'yes' | 'no' | 'maybe'
  message text not null default '' check (char_length(message) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists rsvps_share_idx on public.rsvps (share_code, created_at desc);
alter table public.rsvps enable row level security;

drop policy if exists "Owners read rsvps" on public.rsvps;
create policy "Owners read rsvps" on public.rsvps
  for select using (exists (select 1 from public.shares s where s.code = rsvps.share_code and s.owner = auth.uid()));
drop policy if exists "Owners delete rsvps" on public.rsvps;
create policy "Owners delete rsvps" on public.rsvps
  for delete using (exists (select 1 from public.shares s where s.code = rsvps.share_code and s.owner = auth.uid()));

create or replace function public.submit_rsvp(share_code text, name text, phone text, pax int, meal text, answers jsonb, message text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only wedding websites take RSVPs.
  if not exists (select 1 from public.shares s where s.code = submit_rsvp.share_code and s.data->>'type' = 'wedding-site') then
    raise exception 'This invitation link is not valid';
  end if;
  if pg_column_size(coalesce(answers, '{}'::jsonb)) > 4000 then
    raise exception 'Too many answers';
  end if;
  if coalesce(trim(name), '') = '' then
    raise exception 'Please enter your name';
  end if;
  -- A big wedding gets many answers, but not thousands an hour from one link.
  if (select count(*) from public.rsvps r where r.share_code = submit_rsvp.share_code and r.created_at > now() - interval '1 hour') >= 600 then
    raise exception 'Too many replies right now, please try again in a little while';
  end if;
  insert into public.rsvps (share_code, name, phone, pax, meal, answers, message)
  values (
    share_code,
    left(trim(name), 120),
    left(coalesce(phone, ''), 30),
    greatest(1, least(30, coalesce(pax, 1))),
    case when meal in ('veg', 'jain', 'non-veg') then meal else 'veg' end,
    coalesce(answers, '{}'::jsonb),
    left(coalesce(message, ''), 1000)
  );
end;
$$;

revoke all on function public.submit_rsvp(text, text, text, int, text, jsonb, text) from public;
grant execute on function public.submit_rsvp(text, text, text, int, text, jsonb, text) to anon, authenticated;
