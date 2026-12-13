# Hoardling

A savings jar you share with your party. Log the coins you drop into your real piggy bank, and a dragon, dire wolf or phoenix hatches from its egg and grows as the hoard fills up. Everyone in the hoard sees the same jar, ledger and creature live, along with how much each person added.

**Version 1.6.0** · what changed in each release is in [CHANGELOG.md](CHANGELOG.md).

You can open `index.html` right away: with no keys in `config.js` it runs in **demo mode**, which saves to that browser only and has invites switched off. To share it with friends, follow the four steps below. None of them need you to write any code.

## Your setup so far

- **Supabase project:** "Hoardling" in Vi's Databases, hosted in Singapore (`pleegtsbqsqaqxrlvwoa`).
- **Database:** `supabase/schema.sql`, `supabase/v2.sql`, `supabase/v2-push.sql`, `supabase/v3.sql` and `supabase/v4-security.sql` have all been run on it. `supabase/v5-invite-preview.sql` and `supabase/v6-offline.sql` (for 1.5.0's offline mode) have been run too. **Still to run:** `supabase/v7-coin.sql` for 1.6.0's Master of Coin (until it's run, each person's Master of Coin is kept on their phone only).
- **Notifications:** the `notify` edge function is deployed. Its signing keys live in Supabase Vault, not in this folder.
- **Keys:** `config.js` holds the project URL, the publishable key and the public push key.

**Next:** copy this folder into your repo and push. Vercel redeploys on its own.

## What's in the folder

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The app itself |
| `art.js` | Places the pictures in the scene, stacks the creature layers so they move, and draws the poster, sign and goal banner |
| `art3d/` | Blender renders used in the app: each creature at all 5 stages as moving layers (body, head, tail, wings, crest, and open, happy and sleepy eyes), the eggs, nest, chest at 5 fill levels, the lute in its stand, the bard's lyre, the paper scroll pieces (a rolled scroll, its knob, a slice of roll and the ribbon bow), and the tavern at day, dusk and night |
| `art3d/parts.js` | Where each creature layer sits and the point it turns around (tail base, shoulders, neck) |
| `store.js` | Saving and loading, either Supabase or demo mode |
| `coin.js` | The Master of Coin: the plan that splits money as it comes in, the pouches, the Treasury book, the coin log and the first-time walkthrough |
| `bard.js` | The improvising bard: plucked strings modelled with the Karplus–Strong method, winds and the hurdy-gurdy from oscillators, drums from shaped noise, and the rules that make up the tunes |
| `config.js` | **Your Supabase keys go here** |
| `supabase/schema.sql` | The database: tables, security rules and live updates |
| `supabase/v2.sql` | Added in 1.1.0: goals, challenges, split, pet care, reasons, comments, reactions, notification rules |
| `supabase/v2-push.sql` | Added in 1.1.0: hourly reminders (pg_cron) and access to the push keys |
| `supabase/v3.sql` | Added in 1.3.0: the Debt book and Tavern tab tables, their security rules and live updates |
| `supabase/v4-security.sql` | Added in 1.3.1: limits on guessing codes, flooding and backdating, tab payments the owner confirms, and tighter rules on what can be changed |
| `supabase/v5-invite-preview.sql` | Added in 1.3.2: the preview an invite link shows on the title screen (who invited you, the jar's pet or the tab's name) |
| `supabase/v6-offline.sql` | Added in 1.5.0: entries made offline keep their time (up to 3 days back) and the id the phone gave them, so a change sent twice is saved once |
| `supabase/v7-coin.sql` | Added in 1.6.0: each person's private Master of Coin book, and ids chosen on the phone for Tavern tab payments |
| `vercel.json` | Security headers for the website (which sites the app may load from, no framing, and so on) |
| `.gitignore`, `.vercelignore` | Keep secret files out of GitHub, and keep the Blender and database files off the public website |
| `supabase/functions/notify/` | Edge function that sends push notifications |
| `manifest.webmanifest`, `sw.js`, `icons/` | What makes it installable and work offline. `sw.js` saves the app, the Supabase library, the font and every picture on the phone when it installs. Icons and store screenshots are rendered from the 3D scene |
| `icons/promo-1920x1080.png` | Promo banner for the Play Store "feature graphic" or social posts |
| `blender/hoardling.blend` | The 3D models (wolf, dragon, phoenix, chest, eggs, nest, lute, lyre, scroll, tavern). Text blocks inside it re-render the art: `asset_render.py` (eggs, nest, chest, lute, rooms), `part_render.py` (creature layers), `room_palette.py` (day, dusk and night colours), `tavern_v14.py` (plank platform, bar counter, shadows), `textures_v14.py` (wood, plaster, stone and cobblestone textures, lamps off by day) and `lyre_v14.py` (the lyre) |
| `CHANGELOG.md` | What changed in each version |
| `vercel.json`, `.well-known/` | Hosting settings |

## 1. Set up Supabase (about 5 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql` and click **Run**. Then do the same, in order, with `supabase/v2.sql`, `supabase/v2-push.sql`, `supabase/v3.sql`, `supabase/v4-security.sql`, `supabase/v5-invite-preview.sql`, `supabase/v6-offline.sql` and `supabase/v7-coin.sql`. Running any of them again later is safe.
3. Open **Authentication → Sign In / Providers** and turn on **Allow anonymous sign-ins**. This lets people use the app without making an account first. Leave **Email** on as well, so people can save their account later.
4. Click **Connect** at the top of your project (or open **Settings → API Keys**). Copy the **Project URL** and the **publishable key**, which starts with `sb_publishable_`, into `config.js`. An older project's legacy `anon` key works too.

   ```js
   window.HOARD_CONFIG = {
     supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
     supabaseAnonKey: 'sb_publishable_...'
   };
   ```

   The publishable key is designed to be public. The rules in `schema.sql` make sure only members of a hoard can read it or add to it, and that nobody can log coins under someone else's name. **Never** put the secret key (`sb_secret_…`) in this file.

## 2. Put it online with Vercel

1. Upload this folder to a new GitHub repository. Make sure `config.js` with your keys is included.
2. In [Vercel](https://vercel.com), choose **Add New → Project**, import the repository, set **Framework Preset** to **Other**, and click **Deploy**. There is no build step.
3. Copy your site address, for example `https://coin-hoard.vercel.app`. Back in Supabase, open **Authentication → URL Configuration** and paste it as the **Site URL**, so that email links point back to your app.

## 3. Install it on phones and computers

- **Android (Chrome):** open your site, then tap **Install app**, either in the menu or on the app's own button.
- **iPhone (Safari):** tap **Share → Add to Home Screen**.
- **Windows / Mac (Chrome or Edge):** click the install icon in the address bar.

## 4. Turn it into an Android APK

The app is built as an installable web app, so [PWABuilder](https://www.pwabuilder.com) can wrap it into an APK without Android Studio:

1. Go to pwabuilder.com, paste your Vercel address and click **Start**.
2. Choose **Package for stores → Android → Generate package**, then download the zip.
3. Inside the zip:
   - The `.apk` is for installing on your own phone or sending to friends. On Android, allow installs from that source when asked.
   - The `.aab` is what you upload if you ever publish to Google Play.
   - `assetlinks.json` proves the app and the website belong together.
   - The signing key: **keep it safe**. You need the same key for every future update.
4. Put `assetlinks.json` in this project's `.well-known/` folder and deploy again. Without it, the app shows a small browser address bar at the top.

The APK loads your live website, so any change you deploy to Vercel shows up in the app without rebuilding it.

## Features

Added in 1.1.0 unless noted. The 1.2 and 1.3 look is described under **Look and feel**.

**Goals and motivation**
- **Savings goal:** name it ("New phone") on the Goals tab or when you start a hoard. A banner on the chest shows how close you are, and the whole party gets a celebration when the jar reaches it.
- **Streaks:** days in a row with at least one deposit, for the party and for you. A running streak cheers your pet up.
- **Challenges:** the 52-week challenge or a daily challenge for 30 days. The grid ticks itself off as coins come in.
- **Badges:** 18 of them, from First coin to Full party. They show on the Goals tab and pop up when you earn one.

**Your pet**
- **Feed** (every 4 hours) and **Play** (every 2 hours) are free and shared by the party. A fed, played-with pet is happier; a pet left unfed for a day and a half gets hungry.

**Your party**
- **Contribution split:** when a second person joins, the app asks whether everyone should add the same amount each week or month. The Party tab then shows who's done, on track or behind. You can change it there any time.
- **Comments and reactions** on every ledger entry (tap 💬).
- **Push notifications** for coins in and out, hatching, growing, goals, new members, splits, challenges, comments and reactions. There are also reminders at about 7 pm your time: a streak about to end, your share running late, a quiet jar, a hungry pet, plus a Sunday round-up. Everyone chooses what they hear about under Settings → Notifications. On iPhone, add the app to the Home Screen first.
- **Several jars:** the + button at the top starts or joins another jar, each with its own pet.

**Money between friends (1.3.0)**
- **Debt book (Debts tab):** write down who borrowed coins from you, how much and when, then log their repayments as they come in. Each name shows what they still owe and how much they've paid back. "Paid in full" settles it in one tap, and settled names move to a Settled list with their history kept. Only you can see your Debt book.
- **Tavern tab:** for a group that splits a purchase, such as project supplies, food or a gift. Add what was bought and who's in, and everyone gets an equal share. If one person already paid for everything (abono), mark them as having paid up front: the tab then shows what each person still owes them. Share it with its code (starts with T) or link, and friends pick their name or join with a new one.
  - **The person who opened the tab** can change everything: items, people, who paid up front, anyone's payments, settling, the code and deleting.
  - **Everyone else** can see the tab and log their own payments only.

**The Master of Coin (1.6.0)**
- **A private planner for money coming in.** Tell it what came in (pay, allowance, a client payment, a gift) and it covers your bills first, feeds your hoard, fills a rainy-day chest and shows how much is safe to spend each day until the next pay. It works for people who are working, students, people between jobs (it makes the money last and lets the hoard rest) and freelancers (a holding pouch pays you a steady salary).
- **Needs that change:** day-to-day costs like fare and lunch are planned per day and logged in one tap (Walked, Skipped, or another amount); bills that vary, like electricity and water, get a cushion and are planned from your last three real bills. What you don't spend becomes ✨ leftovers you can sweep into your jar.
- **Pages:** *A purse arrives* (ask for a plan), *Your pouches* (spending money, day to day, bills set aside, the rainy-day chest, your coins in the jar), *Treasury book* (your settings and needs) and *Coin log*.
- The first time you open it, a short walkthrough sets it up; "How does this work?" replays it. Only you can see it; your party only sees the coins you drop into a shared jar.

**Money tools**
- **Withdrawal reasons:** Emergency, Reached the goal, Bills, A treat, Oops or Other.
- **Stats tab:** totals, the jar over time, who added what each month, and why coins came out.
- **Export:** download the ledger as a CSV file that opens in Excel or Google Sheets, or copy it.
- **Coin counter:** tap "Count coins", then tap + for each coin and bill. It adds them up and fills in the amount.

**Polish**
- **Home-screen shortcuts:** long-press the installed app icon for Add coins, Feed, Goals and Stats. "Add coins" opens a compact view with just the pet, the jar and the form. New notifications put a badge on the app icon. A real Android home-screen *widget* needs a native app, which a web app can't provide.
- **Themes:** match the time of day (night from 7 pm), match your device, light or night.
- **Sound effects:** a coin clink, an egg crack, a chirp, munching and a fanfare, all made in the browser. They can be switched off in Settings.

**Look and feel (1.2.0 to 1.4.0)**
- **Start-up:** a short splash screen, a loading screen with a progress bar and tips, then a title screen with your pet. Tap to enter. The title shows once each time you open the app, and shortcuts, invites and notifications skip it. To see it again, tap the Hoardling name in the top corner or use Settings → App → Back to the title screen.
- **3D art:** everything in the room is rendered in Blender. The pets are stacked layers, so they still move: tails wag, wings flap, heads tilt and eyes blink and follow you.
- **The tavern:** a big leaded window with hills, a village and a castle outside, bottle shelves, barrels, a balcony, a bar counter with a mug of ale, and a cobblestone floor. Your beast, the chest and the lute stand on a low plank platform. Walls, wood and stone are textured.
- **Lighting follows the clock:** by day the lamps are off and sunlight slants through the window onto the platform, with dust in the beams; at dusk the light turns orange and the lanterns come on; at night the room is lit by the flickering chandelier and lanterns. A soft vignette frames the scene, a bit stronger at night.
- **Medieval style:** one font (Pirata One) everywhere, parchment panels, wooden buttons, a leather tab strip and ink-and-wax charts.
- **The scroll shelf:** every section is a rolled-up paper scroll on a wooden shelf under the tavern, with its name on a plaque. Tap one and its bow comes undone, it lifts off the shelf, twists flat and unrolls into the reading area with the section's name written at the top. Tap another and the open one rolls back onto the shelf first; tap the empty spot to roll it back up. Every section is the same size, and anything longer scrolls inside the paper. Computers show one long shelf; phones show three shelves of three. Pulling down doesn't reload the app.
- **Welcome guide:** the first time someone opens a jar, a short tour in a parchment window walks them through it, lighting up each part as it goes: the beast, feeding and playing, adding coins, the scroll shelf, the Master of Coin, Debts and Tavern tab, Bestiary and Settings. It shows once per phone or browser; Settings → App → Show the guide again replays it.

## How the app works

- **Growth** is based on the total ever added, compared with the goal. The egg hatches at 5% of the goal, then passes four more stages until the legendary form at 100%. Taking coins out lowers the balance, but the creature never shrinks.
- **Hatching:** when the egg hatches, the chest slides to the middle of the platform and the creature takes its spot beside it.
- **The beasts:** a silver-grey dire wolf, a lilac dragon with pink wings and a fiery phoenix.
- **Behaviours:** the creature blinks, follows your cursor or finger with its eyes, tilts its head (the phoenix sways its crest) and wags its tail. Dragon and phoenix wings flap. Tap it to pet it: it squints happily, blushes and says something in a speech bubble. Pet it too much and it reacts. When nobody has fed the hoard for over a week, it falls asleep.
- **The lute:** tap the lute in its stand to open Bard's corner, a player card right under the room with no popups. It has a carved bard's lyre that sways while music plays, now-playing info, play, skip and a numbered "side a" tracklist for songs from your device (never uploaded). YouTube and Spotify links play inside the same card. Closing the card keeps the bard and your own songs playing; closing it during YouTube or Spotify stops them, since those players can't run hidden. Spotify plays full songs on computers if you're logged in to Spotify in that browser; on phones Spotify only allows 30-second previews inside other apps.
- **The improvising bard:** the first tab in Bard's corner. A medieval band (lyre, lute, hammered dulcimer, ocarina, recorder, hurdy-gurdy and frame drum) makes up new tunes as it plays, in four moods: Lively, Gentle, Night, or By the hour (following the tavern's time of day). Instruments can be switched on and off. It's synthesised live in `bard.js` with no sound files, so it works offline, and it plays a little flourish when coins go in.
- **With the screen off:** the bard keeps playing when the phone is locked. The lock screen, notification shade, headphones and car controls show the tune with play, pause, skip and stop.
- **Tavern music:** an original background tune (`audio/tavern.mp3`, made for this app, free to use) starts after your first tap, as browsers require, and loops without a gap. Turn it on or off with the music button in the header or in Bard's corner. It fades out while your own music plays.
- **Offline:** the app opens and works with no internet, once it has been opened with internet. Each time it loads your jars, debt book and tavern tabs it keeps a copy on the phone; with no connection it shows that copy, with an **Offline** badge in the header. Coins in and out, comments, reactions, feeding, playing and Debt book changes made offline appear straight away marked "waiting to sync", wait in a queue on the phone, and are sent in order as soon as the connection is back ("Synced 3 changes made offline"). The party gets their notifications then. If the server turns a change down (say a friend emptied the jar first), the app says so and drops it. Starting a jar, joining, invites, settings and other Tavern tab changes need a connection and say so. Signing out is blocked while changes are still waiting, so nothing is lost. Since 1.6.0 the app opens straight from the saved copy and updates it in the background, saves every jar you're in for offline use, also queues renames and Tavern tab payments, and on Android sends queued changes even after the app is closed (it tells you next time you open it).
- **Mood** depends on how recently anyone fed the hoard, and drops after a few quiet days.
- **Party tab:** shows each member's share of all coins added, plus the invite code and an invite link. The owner can remove members or make a new code; their past coins stay in the ledger. Anyone can leave, and only the owner can delete the hoard.
- **Guest accounts** are tied to one device. Nobody needs an email to start: the app makes a guest account by itself. The title screen shows which account you're on. A guest sees "Playing as a guest on this phone · Save your hoard" and can add an email right there (or in **Settings → App**), so their jars can be opened on any phone. On a new phone, use "Already have a hoard? Sign in with email". Sign-in is by an emailed link, with no password.
- **Invite links** open on the title screen: "Mara invited you to Barkada jar" with that jar's pet, or the tab's name for a Tavern tab. Someone who already has Hoardling under an email can tap "Sign in first" so the new jar joins their existing account instead of a new guest one. Home-screen shortcuts and notification taps still skip the title screen.
- **Supabase's built-in email sender** only sends a few emails an hour. That's plenty for a group of friends; if many people sign up at once, add your own email sender under Authentication → Emails → SMTP in Supabase.
- **The window** shows the real time of day: a blue sky, a sunset, or a starry night with a moon over the castle.

## Security

Hoardling was checked against the usual ways people attack small apps. Each rule is enforced by the database, so it holds even for someone who skips the app and talks to Supabase directly with the public key.

- **No admin pages.** There is no `/admin`. Owner-only actions (removing members, deleting a hoard, managing a tab) are checked by the database, not just hidden in the app.
- **Changing an ID in the link does nothing.** Every table only shows rows to the people in that hoard or tab, and your Debt book and Master of Coin only to you. A stranger with a real ID sees nothing.
- **The key in the browser is the public one.** `config.js` holds only the publishable key and the public push key. The secret key, the push signing key and the reminder secret live in Supabase Vault. `.gitignore` keeps `.env` and key files out of GitHub.
- **Prices and amounts can't be bent.** Amounts must be above zero and below a sane limit (no −1, no "NaN"), a jar can't go below empty, only the tab owner can change the bill, and nobody can set the date a coin or payment was logged.
- **No faked payments.** A payment a member logs on a Tavern tab says "waiting to be confirmed" and doesn't count until the owner taps Confirm.
- **No flooding.** At most 30 coins, 20 comments and 30 tab payments a minute per person, counted by when they reach the server.
- **No rewriting history.** Since 1.5.0 an entry made offline may carry the time it was made, but only up to 3 days back and never in the future; anything else gets the server's time.
- **No promoting yourself.** You can only rename yourself; who owns a hoard or tab is set by the database and can't be changed.
- **Codes can't be guessed.** After 10 wrong invite or tab codes in 15 minutes, that account has to wait.
- **Names can't run code.** Everything people type is shown as plain text, and the security headers in `vercel.json` stop the page from running scripts from anywhere but this site and the Supabase library.
- **No uploads, no AI.** Songs you pick play from your own device and are never uploaded, and the app has no AI to trick.

If you ever move to a different Supabase project, change the project address in the `connect-src` part of `vercel.json` too, or the app won't be able to reach it.

## Good to know

- Free Supabase projects can be paused after a period of no activity. If the app says it can't reach the hoard, open your Supabase dashboard and restore the project.
- After you change app files, raise `VERSION` in `sw.js` (for example from `hoardling-v20` to `hoardling-v21`) so installed copies pick up the change. Add a new entry at the top of `CHANGELOG.md`, and change the version line at the top of this README to match. If you add or rename a picture in `art3d/`, add it to the `EXTRA` list in `sw.js` so it's saved for offline use.
