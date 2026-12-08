# Puzzlr

Puzzlr is a browser app with five short brain games a day. Finishing all five adds a day to your streak. It also has a learning path, a friends leaderboard and a profile with achievements. It works on desktop and phones.

Built with React, TypeScript, React Router and Vite, with Supabase for sign-in and saved progress.

![Home screen](docs/screenshots/home.png)

Puzzlr isn't on the web. You run it on your own computer, and it saves your progress to the team's online database. To get it running, follow [Run Puzzlr on your computer](#run-puzzlr-on-your-computer) below. It takes about 15 minutes the first time.

## Run Puzzlr on your computer

These steps are for Madeline and anyone in the class. You don't need to know how to code. Each step ends with a check, so you know it worked before you move on. If something goes wrong, see [If something goes wrong](#if-something-goes-wrong).

**Before you start, you need:**
- A Mac or Windows computer with an internet connection.
- A Google account, to sign in.
- The two lines for the `.env.local` file from the Puzzlr team. They connect the app to the team's database, and the team sends them to you privately. They start with `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=`.

You'll type a few commands into a **terminal**, a window where you type instructions instead of clicking. Type each command exactly as shown, or copy and paste it, then press **Enter**.

### Step 1: Install Node.js

Puzzlr needs a recent version of Node.js to run.

1. Go to [nodejs.org](https://nodejs.org) and download the **LTS** version for your computer.
2. Open the file you downloaded and click through the installer, keeping all the default options. On a Mac, it asks for your computer's password near the end.
3. Open a terminal. If you already had one open, close it and open a new one, because a terminal opened before the install can't find Node.
   - **Mac:** press **⌘ Command + Space**, type `Terminal`, and press **Enter**.
   - **Windows:** press the **Windows key**, type `cmd`, and open **Command Prompt**. Use Command Prompt rather than PowerShell.
4. Type this command and press **Enter**:

   ```sh
   node -v
   ```

✅ **Check:** it prints a version like `v26.14.0`. Any `v26` or higher works. If you already had an older Node, `v24.15.0` or newer and `v22.22.2` or newer also work. Anything older, like `v24.13.0` or `v20.x`, is too old, so install the LTS version as described above.

### Step 2: Download Puzzlr

1. Go to [github.com/kimayajoshi18/320-brain-games](https://github.com/kimayajoshi18/320-brain-games). You don't need a GitHub account.
2. Click the green **Code** button, then **Download ZIP**.
3. Unzip the file:
   - **Mac:** double-click `320-brain-games-main.zip` in your Downloads folder. If you downloaded it with Safari, it may already be unzipped for you, so look for the `320-brain-games-main` folder.
   - **Windows:** right-click `320-brain-games-main.zip`, choose **Extract All…**, then **Extract**.

✅ **Check:** you have a folder named `320-brain-games-main` that contains files called `package.json` and `README.md`. On Windows, **Extract All** often puts a second `320-brain-games-main` folder inside the first. If it does, the inner folder is the one with `package.json`, and it's the folder to use from now on.

### Step 3: Open the terminal in the Puzzlr folder

- **Mac:** in the terminal, type `cd` followed by a space (don't press Enter yet). Then drag the `320-brain-games-main` folder from Finder onto the terminal window, and press **Enter**.
- **Windows:** open the folder that contains `package.json` in File Explorer. Click the address bar at the top, type `cmd`, and press **Enter**. A Command Prompt opens in that folder.

Then list the files in the folder:
- **Mac:** `ls`
- **Windows:** `dir`

✅ **Check:** `package.json` is in the list. If it isn't, you're in the wrong folder, so repeat this step.

### Step 4: Add the team's database keys

1. Make a copy of the example settings file named `.env.local`, and open it:
   - **Mac:**

     ```sh
     cp .env.example .env.local
     open -e .env.local
     ```

   - **Windows:**

     ```sh
     copy .env.example .env.local
     notepad .env.local
     ```

2. A text editor opens (TextEdit on a Mac, Notepad on Windows). Delete everything in it, then paste the two lines the team sent you. The file should contain only those two lines:

   ```
   VITE_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...a long string...
   ```

   Don't put spaces or quote marks around the `=` or the values.
3. Save the file (**⌘ Command + S** on a Mac, **Ctrl + S** on Windows) and close the editor.

✅ **Check:** the command below prints your two lines back, starting with `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=`:
- **Mac:** `cat .env.local`
- **Windows:** `type .env.local`

Keep these keys to yourself. Don't post them anywhere public.

### Step 5: Install and start Puzzlr

1. Download the parts Puzzlr is built from. This takes a minute or two and only needs to be done once:

   ```sh
   npm install
   ```

   ✅ **Check:** the output includes a line like `added 244 packages, and audited 245 packages in 30s`. You can ignore the rest:
   - a message about "vulnerabilities" that suggests `npm audit fix` (don't run it),
   - lines starting with `npm warn install-scripts`,
   - lines starting with `npm notice` that say a new npm version is available (don't install it).

   A line that starts with `npm error` is a real problem, and so is `npm warn EBADENGINE`: see [If something goes wrong](#if-something-goes-wrong).
2. Start Puzzlr:

   ```sh
   npm run dev
   ```

   ✅ **Check:** after a few seconds it shows `➜  Local:   http://localhost:5173/`.
3. Open **[http://localhost:5173](http://localhost:5173)** in Chrome, Safari, Edge or Firefox. Use exactly this address. Google sign-in won't work on `127.0.0.1` or on any other number after the colon.

Leave the terminal open while you play, because closing it stops Puzzlr. When you're done, click the terminal and press **Ctrl + C** to stop it. On Windows, if it asks `Terminate batch job (Y/N)?`, type `Y` and press **Enter**.

**Next time:** you only need Step 3, then `npm run dev`, then open [http://localhost:5173](http://localhost:5173). You don't need to repeat the install or the keys.

### Step 6: Sign in

1. On the Puzzlr page, click **Continue with Google** and choose your Google account. Google's page says *"Sign in to continue to kglalgwpjqbolpqrebxa.supabase.co"*. That's the team's database, so this is expected.
2. Google sends you back to Puzzlr. The first time, there's a short survey of 7 steps. Pick an answer and press **Next** on each one, then **Start playing** on the last step. You can also press **Skip** at the top to skip the whole survey. Then you see today's games.

✅ **Check:** open the **Profile** tab. It shows your Google name. If it shows **Sam R.** instead, Puzzlr didn't find your keys: see [If something goes wrong](#if-something-goes-wrong).

You're set up. [Using the app](#using-the-app) explains how to play.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `command not found: node` or `npm` (Mac), or `'node' is not recognized` (Windows) | Node isn't installed, or the terminal was open before you installed it. Do Step 1 again, then close the terminal and open a new one. |
| `running scripts is disabled on this system` | You're in PowerShell. Open **Command Prompt** instead (Step 1). |
| `npm error enoent Could not read package.json` | The terminal isn't in the Puzzlr folder. Do Step 3 again. |
| `npm warn EBADENGINE` or `Unsupported engine` | Your Node is too old. Install the LTS version from Step 1, open a new terminal, and run `npm install` again. |
| `Port 5173 is in use, trying another one...` and an address with `5174` | Puzzlr is already running in another terminal window. Close the other terminal windows, then run `npm run dev` again until it shows `5173`. |
| The Profile tab shows **Sam R.**, or **Continue with Google** signs you in without opening Google's page | Puzzlr can't see your keys, so it's in demo mode. Check the file is named exactly `.env.local` and contains your two lines (Step 4), then stop Puzzlr with **Ctrl + C** and run `npm run dev` again. |
| `Access blocked: … has not completed the Google verification process` | The team needs to add your Google email to their Google sign-in. Send it to them and try again later. |
| After choosing your Google account, you land on a different site or an error page | Make sure you opened exactly `http://localhost:5173`. If you did, ask the team to check the Supabase redirect URLs (see [For the team](#for-the-team-before-sharing-the-keys)). |
| The page is blank | Make sure the terminal still shows `npm run dev` running, then reload the page. |

### For the team: before sharing the keys

Check these before sending the two `.env.local` lines to Madeline or the class:
- In Supabase, all the SQL files in `supabase/` have been run (see [With Supabase](#with-supabase-real-sign-in-and-saved-progress)).
- **Authentication > Providers > Google** is on, and **Authentication > URL Configuration > Redirect URLs** includes `http://localhost:5173`.
- In Google Cloud, the OAuth consent screen is published, or Madeline's Google email is added under **Test users**.
- Send the lines privately (email or a direct message), not in a public channel or a file in this repo.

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

You need Node 22.22.2+, 24.15+ or 26+. Some dependencies (jsdom, used by the tests) need these exact minimums, so older versions print `EBADENGINE` warnings.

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

With no `.env.local`, the app runs in demo mode. **Log in** and **Continue with Google** both sign you in as a demo player, Sam R., who has a 12-day streak and some scores, and progress is saved in `localStorage`. To start with no progress, choose **Play as guest** instead. The Friends leaderboard needs Supabase, so it stays empty in demo mode.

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

## Not built

Not built: sending reminders and inviting friends from contacts. The app isn't deployed and has no public URL, so it runs locally (see [Run Puzzlr on your computer](#run-puzzlr-on-your-computer)).
