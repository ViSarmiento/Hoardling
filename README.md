# Hoardling

A savings jar you share with your party. Log the coins you drop into your real piggy bank, and a dragon, dire wolf or phoenix hatches from its egg and grows as the hoard fills up. Everyone in the hoard sees the same jar, ledger and creature live, along with how much each person added.

You can open `index.html` right away: with no keys in `config.js` it runs in **demo mode**, which saves to that browser only and has invites switched off. To share it with friends, follow the four steps below. None of them need you to write any code.

## What's in the folder

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The app itself |
| `art.js` | All the drawings: creatures, eggs, chest and tavern room |
| `store.js` | Saving and loading, either Supabase or demo mode |
| `config.js` | **Your Supabase keys go here** |
| `supabase/schema.sql` | The database: tables, security rules and live updates |
| `manifest.webmanifest`, `sw.js`, `icons/` | What makes it installable and load offline |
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

## How the app works

- **Growth** is based on the total ever added, compared with the goal. The egg hatches at 5% of the goal, then passes four more stages until the legendary form at 100%. Taking coins out lowers the balance, but the creature never shrinks.
- **Hatching:** when the egg hatches, the chest slides to the middle of the table and the creature takes its spot beside it.
- **Behaviours:** the creature blinks, follows your cursor or finger with its eyes, tilts its head and wags its tail (wings flap for the dragon and phoenix). Tap it to pet it: it squints happily, blushes and says something in a speech bubble. Pet it too much and it reacts. When nobody has fed the hoard for over a week, it falls asleep.
- **The lute:** tap the lute on the wall to open the music player. You can play songs from your device (they are never uploaded), paste a YouTube video or playlist link, or paste a Spotify link. Spotify plays full songs only if you're logged in to Spotify in that browser; otherwise it plays 30-second previews. While music plays, the creature dances and notes float from the lute.
- **Mood** depends on how recently anyone fed the hoard, and drops after a few quiet days.
- **Party tab:** shows each member's share of all coins added, plus the invite code and an invite link. The owner can remove members or make a new code; their past coins stay in the ledger. Anyone can leave, and only the owner can delete the hoard.
- **Guest accounts** are tied to one device. In **Settings → App**, add an email to keep your hoards if you switch phones, then use "Email me a link" on the new device.
- **The window** shows the real time of day: day, dusk or a starry night.

## Good to know

- Free Supabase projects can be paused after a period of no activity. If the app says it can't reach the hoard, open your Supabase dashboard and restore the project.
- After you change app files, raise `VERSION` in `sw.js` (for example to `hoardling-v5`) so installed copies pick up the change.
