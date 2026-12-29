
-- ==========================================
-- FAYLUIZ DATABASE SETUP
-- Private space for Ashok and Faith
-- ==========================================

-- 1. CREATE TABLES

create table if not exists public.couples (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    invite_code text not null unique,
    created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
    id uuid primary key default gen_random_uuid(),
    couple_id uuid not null
        references public.couples(id) on delete cascade,
    user_id uuid not null
        references auth.users(id) on delete cascade,
    joined_at timestamptz not null default now(),

    constraint one_couple_per_user unique (user_id),
    constraint unique_couple_member unique (couple_id, user_id)
);

create table if not exists public.notes (
    id uuid primary key default gen_random_uuid(),
    couple_id uuid not null
        references public.couples(id) on delete cascade,
    user_id uuid not null
        references auth.users(id) on delete cascade,
    content text not null,
    created_at timestamptz not null default now(),

    constraint note_content_length
        check (char_length(trim(content)) between 1 and 2000)
);

-- 2. ENABLE ROW LEVEL SECURITY

alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.notes enable row level security;

-- 3. HELPER FUNCTION
-- Checks whether the logged-in user belongs to a couple.

create or replace function public.is_couple_member(
    p_couple_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.couple_members
        where couple_id = p_couple_id
          and user_id = auth.uid()
    );
$$;

-- 4. CREATE A PRIVATE COUPLE

create or replace function public.create_couple(
    p_name text
)
returns table (
    couple_id uuid,
    invite_code text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
    new_couple_id uuid;
    new_invite_code text;
    clean_name text;
begin
    if auth.uid() is null then
        raise exception 'You must log in first.';
    end if;

    clean_name := trim(p_name);

    if clean_name is null
       or char_length(clean_name) not between 1 and 60 then
        raise exception 'Couple name must be between 1 and 60 characters.';
    end if;

    if exists (
        select 1
        from public.couple_members
        where user_id = auth.uid()
    ) then
        raise exception 'You already belong to a couple.';
    end if;

    loop
        new_invite_code :=
            upper(substr(
                replace(gen_random_uuid()::text, '-', ''),
                1,
                16
            ));

        exit when not exists (
            select 1
            from public.couples
            where couples.invite_code = new_invite_code
        );
    end loop;

    insert into public.couples (name, invite_code)
    values (clean_name, new_invite_code)
    returning id into new_couple_id;

    insert into public.couple_members (couple_id, user_id)
    values (new_couple_id, auth.uid());

    return query
    select new_couple_id, new_invite_code;
end;
$$;

-- 5. JOIN AN EXISTING COUPLE

create or replace function public.join_couple(
    p_invite_code text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    selected_couple_id uuid;
    member_count integer;
    clean_code text;
begin
    if auth.uid() is null then
        raise exception 'You must log in first.';
    end if;

    clean_code := upper(trim(p_invite_code));

    if clean_code is null or char_length(clean_code) <> 16 then
        raise exception 'Invalid invitation code.';
    end if;

    if exists (
        select 1
        from public.couple_members
        where user_id = auth.uid()
    ) then
        raise exception 'You already belong to a couple.';
    end if;

    select id
    into selected_couple_id
    from public.couples
    where invite_code = clean_code
    for update;

    if selected_couple_id is null then
        raise exception 'Invitation code not found.';
    end if;

    select count(*)
    into member_count
    from public.couple_members
    where couple_id = selected_couple_id;

    if member_count >= 2 then
        raise exception 'This couple space already has two members.';
    end if;

    insert into public.couple_members (couple_id, user_id)
    values (selected_couple_id, auth.uid());

    return selected_couple_id;
end;
$$;

-- 6. REMOVE OLD POLICIES IF THEY EXIST

drop policy if exists "Members can view their couple"
on public.couples;

drop policy if exists "Members can view couple membership"
on public.couple_members;

drop policy if exists "Members can view their notes"
on public.notes;

drop policy if exists "Members can create notes"
on public.notes;

drop policy if exists "Authors can delete their notes"
on public.notes;

-- 7. CREATE SECURITY POLICIES

create policy "Members can view their couple"
on public.couples
for select
to authenticated
using (
    public.is_couple_member(id)
);

create policy "Members can view couple membership"
on public.couple_members
for select
to authenticated
using (
    public.is_couple_member(couple_id)
);

create policy "Members can view their notes"
on public.notes
for select
to authenticated
using (
    public.is_couple_member(couple_id)
);

create policy "Members can create notes"
on public.notes
for insert
to authenticated
with check (
    user_id = auth.uid()
    and public.is_couple_member(couple_id)
);

create policy "Authors can delete their notes"
on public.notes
for delete
to authenticated
using (
    user_id = auth.uid()
    and public.is_couple_member(couple_id)
);

-- 8. SET DATABASE PERMISSIONS

revoke all on public.couples from anon, authenticated;
revoke all on public.couple_members from anon, authenticated;
revoke all on public.notes from anon, authenticated;

grant select on public.couples to authenticated;
grant select on public.couple_members to authenticated;

grant select, insert, delete
on public.notes to authenticated;

revoke all on function public.is_couple_member(uuid)
from public, anon;

grant execute on function public.is_couple_member(uuid)
to authenticated;

revoke all on function public.create_couple(text)
from public, anon;

grant execute on function public.create_couple(text)
to authenticated;

revoke all on function public.join_couple(text)
from public, anon;

grant execute on function public.join_couple(text)
to authenticated;

-- ==========================================
-- FAYLUIZ DATABASE SETUP COMPLETE
-- ==========================================
