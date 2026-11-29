-- Expand MeDylan schema to support 3 new games: 2048, minesweeper, memory-match

alter table public.game_sessions
  drop constraint if exists game_sessions_game_id_check;

alter table public.game_sessions
  add constraint game_sessions_game_id_check
  check (game_id in ('sudoku','tetris','block-blast','brick-breaker','2048','minesweeper','memory-match'));

alter table public.game_progress
  drop constraint if exists game_progress_game_id_check;

alter table public.game_progress
  add constraint game_progress_game_id_check
  check (game_id in ('sudoku','tetris','block-blast','brick-breaker','2048','minesweeper','memory-match'));

alter table public.leaderboard_records
  drop constraint if exists leaderboard_records_game_id_check;

alter table public.leaderboard_records
  add constraint leaderboard_records_game_id_check
  check (game_id in ('sudoku','tetris','block-blast','brick-breaker','2048','minesweeper','memory-match'));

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

  if (p_game_id not in ('sudoku', 'minesweeper', 'memory-match') and v_score > 0)
     or (p_game_id in ('sudoku', 'minesweeper', 'memory-match') and p_result = 'won' and v_score > 0) then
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
