-- MeDylan Game Gallery Schema & Atomic RPCs

-- 1. Profiles table (no PII email stored here so public leaderboard queries stay safe)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username is null or (char_length(username) >= 2 and char_length(username) <= 32)),
  display_name text not null default 'Player',
  avatar_url text,
  theme text not null default 'midnight-arcade' check (theme in ('midnight-arcade','cozy-paper','synthwave-sunset','forest-zen','deep-ocean')),
  locale text not null default 'vi' check (locale in ('vi','en')),
  coins integer not null default 150 check (coins >= 0),
  total_xp integer not null default 0 check (total_xp >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Game play history sessions
create table if not exists public.game_sessions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null check (game_id in ('sudoku','tetris','block-blast','brick-breaker')),
  mode text not null default 'classic' check (mode in ('classic','campaign','endless')),
  difficulty text not null check (difficulty in ('easy','medium','hard','expert')),
  level_number integer not null default 1 check (level_number >= 1),
  score integer not null default 0 check (score >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  result text not null check (result in ('won','lost','completed','abandoned')),
  hints_used integer not null default 0 check (hints_used >= 0),
  coins_earned integer not null default 0 check (coins_earned >= 0),
  metadata jsonb not null default '{}'::jsonb,
  played_at timestamptz not null default now()
);

create index if not exists idx_game_sessions_user_played
  on public.game_sessions (user_id, played_at desc);

create index if not exists idx_game_sessions_game_diff_score
  on public.game_sessions (game_id, difficulty, score desc);

-- 3. Per-user per-game progression, upgrades & mid-game resume snapshot
create table if not exists public.game_progress (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null check (game_id in ('sudoku','tetris','block-blast','brick-breaker')),
  highest_level integer not null default 1 check (highest_level >= 1),
  level_stars jsonb not null default '{}'::jsonb,
  upgrades jsonb not null default '{}'::jsonb,
  saved_state jsonb,
  saved_difficulty text check (saved_difficulty is null or saved_difficulty in ('easy','medium','hard','expert')),
  saved_level integer,
  total_games integer not null default 0 check (total_games >= 0),
  total_wins integer not null default 0 check (total_wins >= 0),
  best_score integer not null default 0 check (best_score >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);

-- 4. Difficulty-divided Leaderboard Records
create table if not exists public.leaderboard_records (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null check (game_id in ('sudoku','tetris','block-blast','brick-breaker')),
  difficulty text not null check (difficulty in ('easy','medium','hard','expert')),
  best_score integer not null default 0 check (best_score >= 0),
  best_time_seconds integer check (best_time_seconds is null or best_time_seconds >= 0),
  highest_level integer not null default 1 check (highest_level >= 1),
  hints_used integer not null default 0 check (hints_used >= 0),
  achieved_at timestamptz not null default now(),
  unique (user_id, game_id, difficulty)
);

create index if not exists idx_leaderboard_records_ranking
  on public.leaderboard_records (game_id, difficulty, best_score desc, best_time_seconds asc nulls last);

create index if not exists idx_leaderboard_records_user
  on public.leaderboard_records (user_id);

-- 5. Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace trigger trg_game_progress_updated_at
  before update on public.game_progress
  for each row execute function public.set_updated_at();

-- 6. Auto-create profile when a new user registers via Email or Google OAuth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
  v_avatar_url text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Player'
  );
  v_avatar_url := nullif(trim(coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '')), '');

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, left(v_display_name, 48), v_avatar_url)
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 7. Enable RLS and configure explicit policies
alter table public.profiles enable row level security;
alter table public.game_sessions enable row level security;
alter table public.game_progress enable row level security;
alter table public.leaderboard_records enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can view own game sessions"
  on public.game_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own game sessions"
  on public.game_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own game sessions"
  on public.game_sessions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view own game progress"
  on public.game_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own game progress"
  on public.game_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own game progress"
  on public.game_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own game progress"
  on public.game_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Leaderboards are publicly readable"
  on public.leaderboard_records for select
  to anon, authenticated
  using (true);

create policy "Users can insert own leaderboard records"
  on public.leaderboard_records for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own leaderboard records"
  on public.leaderboard_records for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 8. Explicit Grants
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;

grant select, insert, delete on public.game_sessions to authenticated;

grant select, insert, update, delete on public.game_progress to authenticated;

grant select on public.leaderboard_records to anon;
grant select, insert, update on public.leaderboard_records to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- 9. Atomic RPC: record_game_completion
create or replace function public.record_game_completion(
  p_game_id text,
  p_mode text,
  p_difficulty text,
  p_level_number integer,
  p_score integer,
  p_duration_seconds integer,
  p_result text,
  p_hints_used integer,
  p_coins_earned integer,
  p_xp_earned integer,
  p_stars integer default 0,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_coins integer := greatest(0, least(coalesce(p_coins_earned, 0), 2000));
  v_xp integer := greatest(0, least(coalesce(p_xp_earned, 0), 5000));
  v_stars integer := greatest(0, least(coalesce(p_stars, 0), 3));
  v_score integer := greatest(0, coalesce(p_score, 0));
  v_duration integer := greatest(0, coalesce(p_duration_seconds, 0));
  v_hints integer := greatest(0, coalesce(p_hints_used, 0));
  v_level integer := greatest(1, coalesce(p_level_number, 1));
  v_is_win boolean := p_result in ('won', 'completed');
  v_existing_prog public.game_progress%rowtype;
  v_existing_lb public.leaderboard_records%rowtype;
  v_merged_stars jsonb;
  v_next_highest integer;
  v_new_best_score integer;
  v_is_new_record boolean := false;
  v_new_coins integer;
  v_new_xp integer;
  v_old_star integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  insert into public.profiles (id)
  values (v_uid)
  on conflict (id) do nothing;

  insert into public.game_sessions (
    user_id, game_id, mode, difficulty, level_number, score,
    duration_seconds, result, hints_used, coins_earned, metadata
  ) values (
    v_uid, p_game_id, p_mode, p_difficulty, v_level, v_score,
    v_duration, p_result, v_hints, v_coins, coalesce(p_metadata, '{}'::jsonb)
  );

  insert into public.game_progress (user_id, game_id)
  values (v_uid, p_game_id)
  on conflict (user_id, game_id) do nothing;

  select * into v_existing_prog
  from public.game_progress
  where user_id = v_uid and game_id = p_game_id
  for update;

  if p_mode = 'campaign' and v_is_win then
    v_next_highest := greatest(v_existing_prog.highest_level, v_level + 1);
  else
    v_next_highest := greatest(v_existing_prog.highest_level, v_level);
  end if;

  v_merged_stars := coalesce(v_existing_prog.level_stars, '{}'::jsonb);
  if p_mode = 'campaign' and v_stars > 0 then
    v_old_star := coalesce((v_merged_stars ->> v_level::text)::integer, 0);
    if v_stars > v_old_star then
      v_merged_stars := v_merged_stars || jsonb_build_object(v_level::text, v_stars);
    end if;
  end if;

  v_new_best_score := greatest(v_existing_prog.best_score, v_score);

  update public.game_progress
  set
    highest_level = v_next_highest,
    level_stars = v_merged_stars,
    total_games = v_existing_prog.total_games + 1,
    total_wins = v_existing_prog.total_wins + case when v_is_win then 1 else 0 end,
    best_score = v_new_best_score,
    saved_state = case when p_result in ('won', 'lost', 'completed') then null else v_existing_prog.saved_state end,
    saved_difficulty = case when p_result in ('won', 'lost', 'completed') then null else v_existing_prog.saved_difficulty end,
    saved_level = case when p_result in ('won', 'lost', 'completed') then null else v_existing_prog.saved_level end
  where id = v_existing_prog.id;

  if (p_game_id <> 'sudoku' and v_score > 0) or (p_game_id = 'sudoku' and p_result = 'won' and v_score > 0) then
    select * into v_existing_lb
    from public.leaderboard_records
    where user_id = v_uid and game_id = p_game_id and difficulty = p_difficulty
    for update;

    if not found then
      v_is_new_record := true;
      insert into public.leaderboard_records (
        user_id, game_id, difficulty, best_score, best_time_seconds,
        highest_level, hints_used, achieved_at
      ) values (
        v_uid, p_game_id, p_difficulty, v_score, v_duration,
        v_next_highest, v_hints, now()
      );
    else
      if v_score > v_existing_lb.best_score
         or (v_score = v_existing_lb.best_score and v_duration < coalesce(v_existing_lb.best_time_seconds, 2147483647)) then
        v_is_new_record := true;
        update public.leaderboard_records
        set
          best_score = v_score,
          best_time_seconds = v_duration,
          highest_level = greatest(v_existing_lb.highest_level, v_next_highest),
          hints_used = v_hints,
          achieved_at = now()
        where id = v_existing_lb.id;
      else
        update public.leaderboard_records
        set highest_level = greatest(v_existing_lb.highest_level, v_next_highest)
        where id = v_existing_lb.id;
      end if;
    end if;
  end if;

  update public.profiles
  set
    coins = coins + v_coins,
    total_xp = total_xp + v_xp
  where id = v_uid
  returning coins, total_xp into v_new_coins, v_new_xp;

  return jsonb_build_object(
    'coins', v_new_coins,
    'total_xp', v_new_xp,
    'best_score', v_new_best_score,
    'is_new_record', v_is_new_record,
    'highest_level', v_next_highest,
    'level_stars', v_merged_stars
  );
end;
$$;

-- 10. Atomic RPC: spend_coins_for_upgrade
create or replace function public.spend_coins_for_upgrade(
  p_game_id text,
  p_upgrade_key text,
  p_cost integer,
  p_max_level integer default 5
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_coins integer;
  v_upgrades jsonb;
  v_current integer;
  v_new_upgrades jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_cost is null or p_cost <= 0 then
    raise exception 'Invalid upgrade cost';
  end if;
  if p_upgrade_key is null or length(trim(p_upgrade_key)) = 0 then
    raise exception 'Invalid upgrade key';
  end if;

  select coins into v_coins
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found';
  end if;

  if v_coins < p_cost then
    raise exception 'Insufficient coins';
  end if;

  insert into public.game_progress (user_id, game_id)
  values (v_uid, p_game_id)
  on conflict (user_id, game_id) do nothing;

  select coalesce(upgrades, '{}'::jsonb) into v_upgrades
  from public.game_progress
  where user_id = v_uid and game_id = p_game_id
  for update;

  v_current := coalesce((v_upgrades ->> p_upgrade_key)::integer, 0);
  if v_current >= p_max_level then
    raise exception 'Max upgrade level reached';
  end if;

  v_new_upgrades := v_upgrades || jsonb_build_object(p_upgrade_key, v_current + 1);

  update public.profiles
  set coins = coins - p_cost
  where id = v_uid;

  update public.game_progress
  set upgrades = v_new_upgrades
  where user_id = v_uid and game_id = p_game_id;

  return jsonb_build_object(
    'coins', v_coins - p_cost,
    'upgrades', v_new_upgrades
  );
end;
$$;

-- 11. Atomic RPC: spend_coins_for_hint
create or replace function public.spend_coins_for_hint(
  p_cost integer
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_coins integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_cost is null or p_cost < 0 then
    raise exception 'Invalid hint cost';
  end if;

  select coins into v_coins
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found';
  end if;

  if v_coins < p_cost then
    raise exception 'Insufficient coins';
  end if;

  update public.profiles
  set coins = coins - p_cost
  where id = v_uid;

  return jsonb_build_object('coins', v_coins - p_cost);
end;
$$;

grant execute on function public.record_game_completion(text, text, text, integer, integer, integer, text, integer, integer, integer, integer, jsonb) to authenticated;
grant execute on function public.spend_coins_for_upgrade(text, text, integer, integer) to authenticated;
grant execute on function public.spend_coins_for_hint(integer) to authenticated;
