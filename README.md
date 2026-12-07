# Puzzlr

Puzzlr is a browser app with five short brain games a day. Finishing all five adds a day to your streak. It also has a learning path, a friends leaderboard and a profile with achievements. It works on desktop and phones.

Built with React, TypeScript, React Router and Vite, with Supabase for sign-in and saved progress.

![Home screen](docs/screenshots/home.png)

## Using the app

1. **Start.** On the landing page, choose **Play as guest** to try it right away, or **Continue with Google** to keep your progress. On a first visit, a short survey asks what you want to train, how often you forget things or lose focus, how comfortable you are with numbers, when you usually play and your age range. Your answer about when you play sets your reminder time.
2. **Play today's five.** The **Today** tab lists the daily games in order. Press **Play** on the highlighted one. The ✕ in the top corner exits a game.
3. **See your result.** After each game you get your points, your stats, your top 3 scores and a short "Why this helps" note with its research source. **Next game** takes you to the next one.
4. **Keep your streak.** Finish all five in a day to add a day to your streak. Replaying a game you've already finished today, for example from **Keep practicing**, is practice and doesn't change the streak.
5. **Other tabs.**
   - **Path:** your day-by-day progress and the next streak reward.
   - **Friends:** a weekly or monthly leaderboard. Add friends by email or with a link.
   - **Profile:** achievements, high scores, reminder time, redo the survey, sign out.

The moon button switches to dark mode. Guest progress only lasts for the browser tab, and signing in keeps it.

| Results | Path | Profile |
| --- | --- | --- |
| ![Results](docs/screenshots/results.png) | ![Path](docs/screenshots/path.png) | ![Profile](docs/screenshots/profile.png) |

<img src="docs/screenshots/home-phone.png" alt="Home screen on a phone" width="240">

## The games

Each game takes a minute or two.

**Scoring is the same for every game:** finishing is worth 750 points, plus up to 540 for speed (6 points per second under 90 seconds). A mistake adds 3 seconds to your time and a hint adds 5, so a fast, clean round scores about 1,290.

### Memory: remembering things
Flip two cards at a time to find matching pairs. There are 5 rounds of 4, 6, 8, 12 and 16 cards, and 2 minutes for all of them. If time runs out, you get part of the 750 for the pairs you found. Pairs that don't match count as mistakes.

![Memory](docs/screenshots/memory.png)

### Numbers: thinking with numbers
Numbers opens a menu with two games, and either one counts for the day.
- **Number Grid:** a 5×5 grid of four connected equations (two across, two down) with 4 blanks. Type a number in each blank and press **Enter**. Wrong entries are mistakes, and **Hint** highlights an equation to work on.
- **Expression Equality:** decide whether two expressions are **Equal** or **Not Equal**. There are 20 rounds: addition first, then −, × and ÷ are added every 5 rounds. Wrong answers are mistakes.

| Menu | Number Grid | Expression Equality |
| --- | --- | --- |
| ![Numbers menu](docs/screenshots/numbers.png) | ![Number Grid](docs/screenshots/numbers-grid.png) | ![Expression Equality](docs/screenshots/numbers-expressions.png) |

### Colors: noticing details
Two pictures of shapes. Click the differences on the right-hand picture. Levels go from 5 to 8 differences, and later levels use slight shades of a color instead of a new color. You move up a level every 3 rounds. Wrong taps are mistakes, and **Hint** outlines the area of a difference you haven't found. You can't fail. Everyone gets the same puzzle each day, and practice rounds get a new one. The colors are chosen to stay distinguishable for colorblind players.

![Colors](docs/screenshots/colors.png)

### Color Word: staying focused
A color name is shown in a colored ink, like the word GREEN written in red. Pick the **ink color**, not the word. There are 20 rounds, and more of the words and inks mismatch as you go. Wrong answers are mistakes. This is the Stroop test.

![Color Word](docs/screenshots/colorword.png)

### Symbols: holding things in mind
1. **Study:** memorize which number goes with each symbol, then press **I've got them**.
2. **Quick questions:** answer 5 quick questions, each about a new two-digit number and each of a different kind. The kinds are odd or even, prime or not, a multiple of 3, 4 or 5, more or less than a cutoff, a perfect square, and whether the digits add up to more than 10. Each kind has its own two buttons, and the ← / → keys pick the left or right one.
3. **Recall:** pick the number that went with each symbol.

There are 4 rounds of 3, 4, 5 and 6 pairs. Only the recall step is timed. Wrong numbers and wrong quick answers are both mistakes.

![Symbols](docs/screenshots/symbols.png)

## Setup for developers

You need Node 22.22 or newer.

```sh
git clone https://github.com/kimayajoshi18/320-brain-games.git
cd 320-brain-games
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run test:run` | Run the tests once (Vitest). `npm test` watches |
| `npm run lint` | ESLint |
| `npm run build` | Type-check and build to `dist/` |

CI (`.github/workflows/ci.yml`) runs type-checking, tests and the build on every pull request and on every push to `main`.

### Without Supabase (demo mode)

With no `.env.local`, the app runs in demo mode. **Log in** signs you in as a demo player, Sam R., who has a 12-day streak and some scores, and progress is saved in `localStorage`. The Friends leaderboard needs Supabase, so it stays empty in demo mode.

### With Supabase (real sign-in and saved progress)

1. Create a Supabase project. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings > API**.
2. In the Supabase SQL editor, run the files in `supabase/` in this order. Each one is safe to run again.
   1. `game_progress.sql`
   2. `backend_sprint4.sql`
   3. `seed_achievements.sql`
   4. `streak_fixes.sql`
   5. `color_word.sql`
   6. `symbols.sql`
3. Turn on **Authentication > Providers > Google**, and add `http://localhost:5173` under **Authentication > URL Configuration > Redirect URLs**.
4. Restart `npm run dev`.

Sessions, best scores, streaks, achievements, friends and the leaderboard are then stored in Supabase.

## Project layout

```
src/
  components/   shared layout: app shell and nav, game header, week bar, game art
  data/         game catalog (games.ts), achievements, mock data
  games/        one folder per game: memory, numbers, expressions, colors, colorword, symbols
  lib/          scoring, dates, seeded random, Supabase client and queries
  screens/      one file (plus CSS) per screen
  state/        app state: types, pure store functions, React provider
  styles/       design tokens and shared styles
supabase/       SQL for the database: tables, triggers, achievements
docs/           README screenshots
```

Game rules live in plain functions next to each game (for example `src/games/symbols/rounds.ts`), and streak and daily-game logic lives in `src/state/store.ts`. Scoring is in `src/lib/scoring.ts`.

To add a game, add it to `GAMES` in `src/data/games.ts` and route it in `src/screens/Play.tsx`. Then add a SQL file that inserts it into the `games` table with the same `daily_from` date, so existing streaks don't break.

## Not built yet

Not built yet: sending reminders, inviting friends from contacts, and deployment. The app has no public URL yet.
