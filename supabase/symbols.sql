-- Symbols as the fifth daily game.
-- Run after supabase/color_word.sql, in the Supabase SQL editor. Safe to re-run.
--
-- Without this, Symbols scores never reach the leaderboard, and a signed-in player's streak only
-- counts four games while the app shows "5 of 5". The streak function already reads daily_from,
-- so adding the game row is enough; the recompute at the bottom fixes stored streaks.

-- ---------- The game ----------

alter table public.games drop constraint if exists games_category_check;
alter table public.games
  add constraint games_category_check check (category in ('memory', 'numbers', 'colors', 'colorword', 'symbols'));

-- Same date as SYMBOLS_DAILY_FROM in src/data/games.ts.
-- games.id has no default, so take the next one.
insert into public.games (id, name, category, description, how_it_helps, daily_from)
select (select coalesce(max(id), 0) + 1 from public.games),
       'Symbols',
       'symbols',
       'Memorize symbol and number pairs, answer five quick number questions, then recall the numbers.',
       'Practices holding new pairs in mind through a distraction (short-term memory).',
       date '2026-11-28'
 where not exists (select 1 from public.games where category = 'symbols');

-- The quick questions used to be odd-or-even only; keep an existing row's description current.
update public.games
   set description = 'Memorize symbol and number pairs, answer five quick number questions, then recall the numbers.'
 where category = 'symbols';

-- ---------- Streaks ----------

-- Recompute stored streaks now that Symbols is part of the daily set (days before 2026-11-28 are unchanged).
select public.puzzlr_recompute_progress(u.user_id)
  from (select distinct user_id from public.game_sessions) u;
