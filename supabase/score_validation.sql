-- Score validation for game_sessions.
-- The app tops out at 1,290 points (750 for finishing + 90s par x 6 points/second).
-- A score also cannot beat the clock: with duration_sec seconds played, the most anyone can earn
-- is 750 + (90 - duration_sec) x 6 (mistakes and hints only lower it).
-- Rows already in the table are not rechecked, so nothing existing breaks.

-- 1. Look first: any existing sessions that would have failed?
select id, user_id, game_id, score, duration_sec
  from public.game_sessions
 where score < 0 or score > 1290
    or (duration_sec is not null and score > 750 + greatest(0, 90 - duration_sec) * 6 + 6);

-- 2. Hard limits on the score itself.
alter table public.game_sessions drop constraint if exists game_sessions_score_range;
alter table public.game_sessions
  add constraint game_sessions_score_range check (score between 0 and 1290) not valid;

-- 3. Score must be possible for the time played.
create or replace function public.puzzlr_check_score_vs_time()
returns trigger
language plpgsql
as $$
begin
  if new.duration_sec is not null
     and new.score > 750 + greatest(0, 90 - new.duration_sec) * 6 + 6 then
    raise exception 'score % is not possible in % seconds', new.score, new.duration_sec
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists puzzlr_check_score_vs_time on public.game_sessions;
create trigger puzzlr_check_score_vs_time
  before insert on public.game_sessions
  for each row execute function public.puzzlr_check_score_vs_time();
