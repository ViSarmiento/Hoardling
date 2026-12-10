# Hoardling

A savings jar you share with your party. Log the coins you drop into your real piggy bank, and a dragon, dire wolf or phoenix hatches from its egg and grows as the hoard fills up. Everyone in the hoard sees the same jar, ledger and creature live, along with how much each person added.

You can open `index.html` right away: with no keys in `config.js` it runs in **demo mode**, which saves to that browser only and has invites switched off. To share it with friends, follow the four steps below. None of them need you to write any code.

## Your setup so far

- **Supabase project:** "Hoardling" in Vi's Databases, hosted in Singapore (`pleegtsbqsqaqxrlvwoa`).
- **Database:** `supabase/schema.sql` has been run on it. The version 2 update (`supabase/v2.sql` and `supabase/v2-push.sql`) is being applied for you.
- **Notifications:** the `notify` edge function is deployed. Its signing keys live in Supabase Vault, not in this folder.
- **Keys:** `config.js` holds the project URL, the publishable key and the public push key.

**After the version 2 update:** copy this folder into your repo and push. Vercel redeploys on its own.

## What's in the folder

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The app itself |
| `art.js` | All the drawings: creatures, eggs, chest and tavern room |
| `store.js` | Saving and loading, either Supabase or demo mode |
| `config.js` | **Your Supabase keys go here** |
| `supabase/schema.sql` | The database: tables, security rules and live updates |
| `supabase/v2.sql` | Version 2: goals, challenges, split, pet care, reasons, comments, reactions, notification rules |
| `supabase/v2-push.sql` | Version 2: hourly reminders (pg_cron) and access to the push keys |
| `supabase/functions/notify/` | Edge function that sends push notifications |
| `manifest.webmanifest`, `sw.js`, `icons/` | What makes it installable and load offline. Icons and store screenshots are rendered from the 3D scene |
| `icons/promo-1920x1080.png` | Promo banner for the Play Store "feature graphic" or social posts |
| `blender/hoardling.blend` | The 3D models (wolf, dragon, phoenix, chest, tavern set). Open in Blender 4.2+ to re-render icons or art |
| `vercel.json`, `.well-known/` | Hosting settings |

## 1. Set up Supabase (about 5 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql` and click **Run**. Running it again later is safe.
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

## Version 2 features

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

**Money tools**
- **Withdrawal reasons:** Emergency, Reached the goal, Bills, A treat, Oops or Other.
- **Stats tab:** totals, the jar over time, who added what each month, and why coins came out.
- **Export:** download the ledger as a CSV file that opens in Excel or Google Sheets, or copy it.
- **Coin counter:** tap "Count coins", then tap + for each coin and bill. It adds them up and fills in the amount.

**Polish**
- **Home-screen shortcuts:** long-press the installed app icon for Add coins, Feed, Goals and Stats. "Add coins" opens a compact view with just the pet, the jar and the form. New notifications put a badge on the app icon. A real Android home-screen *widget* needs a native app, which a web app can't provide.
- **Themes:** match the time of day (night from 7 pm), match your device, light or night.
- **Sound effects:** a coin clink, an egg crack, a chirp, munching and a fanfare, all made in the browser. They can be switched off in Settings.

## How the app works

- **Growth** is based on the total ever added, compared with the goal. The egg hatches at 5% of the goal, then passes four more stages until the legendary form at 100%. Taking coins out lowers the balance, but the creature never shrinks.
- **Hatching:** when the egg hatches, the chest slides to the middle of the table and the creature takes its spot beside it.
- **Behaviours:** the creature blinks, follows your cursor or finger with its eyes, tilts its head and wags its tail (wings flap for the dragon and phoenix). Tap it to pet it: it squints happily, blushes and says something in a speech bubble. Pet it too much and it reacts. When nobody has fed the hoard for over a week, it falls asleep.
- **The lute:** tap the lute on the wall to open Bard's corner, a player card right under the room with no popups. It has a spinning record, now-playing info, play, skip and a numbered "side a" tracklist for songs from your device (never uploaded). YouTube and Spotify links play inside the same card. Closing the card keeps your own songs playing; closing it during YouTube or Spotify stops them, since those players can't run hidden. Spotify plays full songs only if you're logged in to Spotify in that browser; otherwise it plays 30-second previews.
- **Tavern music:** an original background tune (`audio/tavern.mp3`, made for this app, free to use) starts after your first tap, as browsers require, and loops without a gap. Turn it on or off with the music button in the header or in Bard's corner. It fades out while your own music plays.
- **Mood** depends on how recently anyone fed the hoard, and drops after a few quiet days.
- **Party tab:** shows each member's share of all coins added, plus the invite code and an invite link. The owner can remove members or make a new code; their past coins stay in the ledger. Anyone can leave, and only the owner can delete the hoard.
- **Guest accounts** are tied to one device. In **Settings → App**, add an email to keep your hoards if you switch phones, then use "Email me a link" on the new device.
- **The window** shows the real time of day: day, dusk or a starry night.

## Good to know

- Free Supabase projects can be paused after a period of no activity. If the app says it can't reach the hoard, open your Supabase dashboard and restore the project.
- After you change app files, raise `VERSION` in `sw.js` (for example to `hoardling-v5`) so installed copies pick up the change.
