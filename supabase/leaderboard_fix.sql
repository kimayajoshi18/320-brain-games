-- Leaderboard fix. Run this in the Supabase SQL editor. Safe to re-run.
-- Replaces public.puzzlr_leaderboard. Each player is one row (grouped by user id): with p_game_id 'all'
-- it is their best single score in any game, otherwise their best score in that game.
-- 'all' no longer needs a row in the games table, so a game that is missing there still counts.
-- Two different accounts that share a display name still show as two rows.

create or replace function public.puzzlr_leaderboard(p_game_id text, p_period text, p_friends_only boolean)
returns table (display_name text, score integer, rank integer, is_you boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with since as (
    select case p_period
             when 'week' then date_trunc('week', now() at time zone 'UTC') at time zone 'UTC'
             when 'month' then date_trunc('month', now() at time zone 'UTC') at time zone 'UTC'
           end as starts
  ),
  players as (
    select (select auth.uid()) as uid
    union
    select case when f.requester_id = (select auth.uid()) then f.addressee_id else f.requester_id end
      from public.friendships f
     where f.status = 'accepted'
       and (f.requester_id = (select auth.uid()) or f.addressee_id = (select auth.uid()))
  ),
  best as (
    select s.user_id, max(s.score)::integer as top
      from public.game_sessions s
      left join public.games g on g.id = s.game_id
     where s.played_at >= (select starts from since)
       and (p_game_id is null or lower(p_game_id) = 'all' or lower(g.category) = lower(p_game_id))
       and (not p_friends_only or s.user_id in (select uid from players))
     group by s.user_id
  )
  select p.display_name::text,
         b.top,
         (rank() over (order by b.top desc))::integer,
         b.user_id = (select auth.uid())
    from best b
    join public.profiles p on p.id = b.user_id
   where (select auth.uid()) is not null
   order by b.top desc, p.display_name
   limit 50;
$$;

revoke execute on function public.puzzlr_leaderboard(text, text, boolean) from public, anon;
grant execute on function public.puzzlr_leaderboard(text, text, boolean) to authenticated;
