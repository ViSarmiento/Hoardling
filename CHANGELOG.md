# Changelog

All notable changes to Hoardling are listed here, newest first. Version numbers follow [Semantic Versioning](https://semver.org): a new feature raises the middle number, a fix raises the last one.

The `sw.js` cache name for each release is in brackets. Raise it whenever app files change, so installed copies update.

## [1.6.0] - 2026-12-14 (`hoardling-v20`)

The Master of Coin, a bard who keeps playing with the screen off, and an app that opens instantly and does more offline. Includes a database update, `supabase/v7-coin.sql` (already applied to the Hoardling project).

### Added
- **The Master of Coin.** A new scroll on the shelf (💰) that splits money as it comes in, so you don't go broke before the next one. Tell it how much came in and it covers your bills first, feeds your hoard, fills a rainy-day chest, and tells you how much is safe to spend each day until the next pay. Only you can see it.
  - **Four situations:** Working (a salary), Student (allowance or baon), Between jobs (no regular income: it makes the money you have last, and your hoard rests), and Freelance (client payments go into a holding pouch that pays you a steady salary, so good months cover lean ones).
  - **Bills first, but smarter:** anything due before the next pay is covered in full; bigger bills due later get a share each payday, so they never land on one paycheck. If money is short, it says plainly what's short.
  - **Three kinds of needs:** *day to day* (fare, lunch: about how much a day), *bills that vary* (electricity, water: about how much, with a 15% cushion), and *fixed* or *one-time* costs with their due dates.
  - **One-tap logging** under Today: the usual amount, **Walked · ₱0** or **Skipped · ₱0**, or another amount when a driver overcharges. When a varying bill arrives, type the real amount: if it's lower, the rest is a leftover; if it's higher, the difference comes out of spending money.
  - **✨ Leftovers:** what you didn't spend on day-to-day needs and what's left from cheaper bills add up, ready to sweep into your jar in one tap.
  - **It learns:** after about five days of logging it suggests a better daily amount ("You usually spend about ₱46 a day on fare, not ₱60"), and it plans varying bills from the average of your last three.
  - **Two ways to save:** a set amount every time (enough to reach your goal on time, never less than your chosen percent, and a bit extra on a big payday), or **save what's left** (nothing up front; your hoard grows from leftovers). Extra money such as a gift or bonus goes half to the hoard.
  - **Drops into a real jar:** the hoard's share can go straight into one of your jars as an ordinary entry your party sees, or wait under "Ready for the jar" until you have the money in hand.
  - **A first-time walkthrough** asks seven short questions (where your coins come from, when you get paid, your needs, your goal, your daily minimum, then how it splits). "How does this work?" replays it, and everything can be changed later in the **Treasury book**. A **Coin log** keeps what came in and where it went.
  - The welcome guide has a new step for it.
  - Works offline like the rest of the app. Your plan is kept on the phone and synced; if you use two phones, the newest change wins.
- **The bard plays with the screen off.** Lock your phone and the band keeps playing. The lock screen and notification shade show the tune's name with **play, pause, skip and stop** buttons, and so do headphones and car controls. There's a new **Pause** button in Bard's corner, and pausing picks up from the bar where it stopped.
- **Syncs after you close the app.** Changes made offline are sent by the phone once the connection is back, even if Hoardling is closed (Android, through Background Sync). Next time you open it, a message says what was sent while it was closed.
- **More works offline:** renaming yourself, and logging, deleting and confirming Tavern tab payments. They wait in the queue like coins do.
- **"A new version of Hoardling is ready"** with an **Update** button, instead of updates only showing up on the next launch.

### Changed
- **Opens instantly.** The app shows the copy saved on the phone straight away, then updates it quietly in the background, so a slow connection no longer means a blank wait. A friend's new coins appear a moment later.
- After it starts, the app saves every jar you're in (not just the one you open), your debt book, tavern tabs and Master of Coin for offline use. A jar saved in the last 6 hours isn't downloaded again, and the copies of jars you've left are removed.
- The app asks the phone not to clear its offline copy when space runs low (installed apps usually get this by themselves).
- Your sign-in is also kept where the phone's background sync can use it, so nobody is signed out by the change.
- The Offline badge says when the saved copy was last updated.
- The shelf has nine scrolls: one long shelf on computers, three shelves of three on phones.
- Database (`supabase/v7-coin.sql`): a private `coin_books` table (one row per person, only readable and changeable by its owner, size-limited, and an older offline change can't overwrite a newer one), and the phone may choose a Tavern tab payment's id so one sent twice is saved once.

## [1.5.0] - 2026-12-13 (`hoardling-v19`)

Hoardling works offline, a band for the bard, a title screen that stays put, and a scroll shelf that keeps up with you. Includes a database update, `supabase/v6-offline.sql` (already applied to the Hoardling project).

### Added
- **Offline mode.** The app now opens and works with no internet, once it has been opened with internet on that phone.
  - Every time it loads your jars, debt book and tavern tabs, it keeps a copy on the phone (in IndexedDB). With no connection it shows that copy, and an **Offline** badge appears in the header.
  - Coins in and out, comments, reactions, feeding and playing, and Debt book changes made offline show up straight away, marked **waiting to sync** in the ledger. They wait in a queue on the phone (it survives closing the app) and are sent in order as soon as the connection is back. The badge counts them ("Offline · 3 waiting", then "Syncing 3…"), and a message says when they're done.
  - Your party's notifications for those changes go out when they actually reach the server.
  - If the server turns a queued change down (for example a friend emptied the jar first, so your coins-out no longer fits), it's dropped with a message saying why, along with anything attached to it.
  - Feeding and playing check the timers on the phone too, so feeding twice offline is caught straight away.
  - Starting or joining a jar, invites, settings, tavern tab changes and sign-in need a connection, and now say "You're offline" plainly instead of a vague error. Signing out is blocked while changes are still waiting, so they can't be lost.
  - The app also works on "wifi with no internet": if the network doesn't answer within 4 seconds, the saved copy is used.
- **Everything is saved for offline at install:** the Supabase library, the title font, every creature at every stage, the tavern at every time of day and the tavern tune, not just the pictures you had already seen.
- **The improvising bard.** Bard's corner has a new first tab, **The bard**. Press **Let the bard play** and a small medieval band makes up tunes on the spot, so you never hear the same one twice. Each tune gets a name (like "The Merry Lantern Jig" or "Ember's Lullaby") and shows its key and mode.
  - **The band:** lyre, lute, hammered dulcimer, ocarina, recorder, hurdy-gurdy drone and frame drum with tambourine. Turn any of them on or off; at least one instrument that plays a tune stays on. Your choice is remembered on that phone.
  - **Moods:** Lively (jigs), Gentle (ballads in 3/4), Night (slow lullabies), or **By the hour**, which follows the tavern's time of day.
  - Tunes are built like real folk tunes: a phrase, an answer that comes home, a second part, then the first part again with a new instrument leading. The second wind joins in harmony when a tune comes round again.
  - Adding coins while the band plays sets off a quick run on the dulcimer and a shake of the tambourine.
  - It uses no sound files, so it plays offline. It's made live in the browser (new file `bard.js`) and uses about 3–5% of one processor core.

### Changed
- **The title screen no longer scrolls.** It's a title screen, so it stays put.
- **Scrolls can be changed mid-animation.** Picking another scroll while one is still moving cancels the first straight away and goes to the new one, instead of making you wait. Tapping a scroll while it's opening closes it again. Switching from one open scroll to another is quicker too.
- When the sign-in box is open on the title screen, the beast steps aside and the logo shrinks, so the box and the keyboard fit on small phones.
- Database (`supabase/v6-offline.sql`): the phone may choose the id of a new entry or comment, an entry may carry the time it was made (up to 3 days back, never in the future), and the 30-a-minute limit counts entries by when they reach the server.

### Fixed
- **Swiping on the title screen scrolled the tavern behind it.** Each swipe moved the hidden page, so you entered the tavern halfway down, and on phones the browser bar slid in and out, making the title screen jump. The page behind is now locked while the title screen is up.
- **Empty space around the Spotify player.** The player picked up the styles of the beast-picker cards (they shared a class name), which gave it a border, padding, a background and, on phones, a grid layout. It now sits at Spotify's own size with no gap.
- The Spotify note now says plainly that full songs play on computers when you're logged in to Spotify, and that phones only get 30-second previews inside other apps (Spotify's rule).
- On narrow phones the four music tabs sit in two rows instead of overlapping.

## [1.4.0] - 2026-12-12 (`hoardling-v17`)

A new way to move around the app, a welcome tour, and a reworked tavern. No database changes.

### Added
- **The scroll shelf.** The tab bar and its arrows are gone. Every section is now a rolled-up paper scroll (modelled in Blender: cream paper, turned wooden knobs, a brown ribbon bow) standing on a wooden shelf, each with a name plaque and icon. Tap one: the bow comes undone, the scroll lifts off the shelf, twists flat and unrolls into the reading area. The section's name is written at the top of the paper. Tapping another rolls the open one back onto the shelf first. Phones show two shelves of four; computers show one long shelf.
- **One size for every section.** All sections share the same paper size (about 70% of the screen); longer content scrolls inside the paper instead of stretching the page. The paper stays cream parchment with dark ink in dark mode too.
- **Welcome guide** for new players: an eight-page tour in a parchment window that lights up each part of the screen it explains (the beast, feed and play, adding coins, the scroll shelf, Debts and Tavern tab, Bestiary and Settings, inviting your party and saving a guest account). It shows once per phone or browser, can be skipped, works with the arrow keys and Esc, and can be replayed from Settings → App → **Show the guide again**.
- **Tavern lighting that follows the clock.** Day: lamps off, sunlight slanting through the window panes onto the platform, dust drifting in the beams. Dusk: orange evening light, lanterns on. Night: a dark room lit by the chandelier and lanterns, which gently flicker. A soft vignette frames the scene, a little stronger at night.
- **The bard's lyre** (modelled in Blender: carved wooden body, twisted golden arms with scroll tips, six strings, a flame-carved sound hole and two carved faces) replaces the spinning record in Bard's corner. It sways and a glint runs across the strings while music plays.

### Changed
- **The tavern, re-rendered.** The table is gone: the beast, chest and lute now stand on a low wooden plank platform with nailed boards and corner posts. A bar counter on the left holds the mug of ale. The wooden floor is now irregular cobblestones, and walls, wood and stone have texture (plaster, wood grain, stone grain). Soft shadows sit under the platform, the counter and the barrels.
- The scene shows a little more at the bottom, so the platform's front and the floor are visible. The beast, chest and lute haven't moved.
- The "Wanted" poster hangs a little higher so it doesn't cover the mug on the bar.

### Fixed
- The tavern lamps and chandelier candles no longer glow in broad daylight.

## [1.3.3] - 2026-12-12 (`hoardling-v16`)

### Fixed
- **The dragon egg was invisible.** Since 1.3.0 a new dragon jar showed an empty nest (and an empty "Wanted" poster, egg picker and bestiary card), because the lavender egg picture was rendered with all its parts switched off. It's re-rendered: lavender with pink spots, the same shape and outline as the wolf and phoenix eggs.

## [1.3.2] - 2026-12-12 (`hoardling-v15`)

Sign-in on the title screen, and a title screen for invite links. Run `supabase/v5-invite-preview.sql` after pushing.

### Added
- **Account strip on the title screen**, under the big button:
  - **New player:** "Already have a hoard? Sign in with email", for someone opening Hoardling on a new phone. New players still need no email: "Begin your hoard" starts them as a guest, as before.
  - **Guest with jars:** "Playing as a guest on this phone · Save your hoard". Tapping it opens a small card to add an email, so the jars can be opened on any phone.
  - **Saved account:** "Signed in as v•••@gmail.com · Switch", with the email partly hidden. Switch signs in with another email.
  - Sign-in is by an emailed link, with no password. Clear messages for an email with no hoard yet, an email that's already used, and too many emails at once.
- **Invite links get a title screen:** a gold "You're invited!" badge, "Mara invited you to Barkada jar" and that jar's pet at its current stage, with a **Join the party** button. Tavern tab invites say which tab and show a parchment bill, with an **Open the tab** button. A bad or old code shows a plain "You've been invited" instead.
- **"Sign in first" on invites:** someone who already has Hoardling under an email can sign in before joining, so the new jar lands in their existing account instead of a second guest account. The invite waits for them when they come back from the email link.
- `supabase/v5-invite-preview.sql`: the invite preview. It needs a real code, shows nothing private, and counts towards the same 10-wrong-codes lock as joining.

### Changed
- Invite links no longer skip the title screen. Home-screen shortcuts and notification taps still go straight in.

## [1.3.1] - 2026-12-12 (`hoardling-v14`)

A security update. The app was checked against a list of common attacks on small apps; this release closes the ones that applied. Run `supabase/v4-security.sql` after pushing.

### Added
- **Tab payments wait for the owner:** when a member logs their own payment on a Tavern tab, it shows as "waiting to be confirmed" and doesn't count towards their share until the tab owner taps **Confirm**. Payments the owner logs count straight away. This stops anyone from marking themselves as paid without paying.
- **Security headers** in `vercel.json`: the page may only run scripts from this site and the Supabase library, can't be shown inside another site, and doesn't share more of its address than needed.
- `.gitignore` keeps `.env` and key files out of GitHub, and `.vercelignore` keeps the Blender file, database files and docs off the public website.
- A **Security** section in the README.

### Fixed
- **Guessing invite codes:** after 10 wrong hoard or tab codes in 15 minutes, that account has to wait before trying again.
- **Backdating:** the date of a coin, comment, reaction or tab payment is now always set by the database, so streaks and challenges can't be faked.
- **Flooding:** at most 30 coins, 20 comments and 30 tab payments a minute per person, which also stops a flood of notifications.
- **Tab owners** can now change only a tab's name, currency, who paid up front and whether it's settled, not who owns it or its code. Payments and the "paid up front" person must be on that tab, and an owner can't add a stranger's account to a tab.
- **Odd values:** a jar goal can no longer be "NaN" or endless, and Debt book and Tavern tab currencies must be one the app knows.
- **Notification taps** can only open Hoardling itself.

## [1.3.0] - 2026-12-12 (`hoardling-v13`)

Two new pages for money between friends (the Debt book and the Tavern tab), a lilac dragon, new start-up screens, and fixes for the phone tab bar and the installed app. This version includes everything that was planned for 1.2.1.

### Added
- **Debt book** (new Debts tab): write down who borrowed coins from you, how much and when, then log their repayments as they come in. Each person shows what they still owe and a bar of how much they've paid back. "Paid in full" settles it in one tap, settled names move to a Settled list, and the full history stays. Only you can see your Debt book.
- **Tavern tab** (new tab): for when a group splits a purchase, such as project supplies, food or a gift. Add what was bought and who's in, and everyone gets an equal share. If one person already paid for everything (abono), mark them as having paid up front: the tab then tracks how much each person still owes them. Share the tab with its code (it starts with T) or a link. Friends pick their name from the list, or join with a new name.
  - **The person who opened the tab** can do anything: add or remove items and people, choose who paid up front, log or remove payments for anyone, mark the tab settled, change the code or delete the tab.
  - **Everyone else** can see the whole tab and log their own payments, and nothing more.
- **Splash screen:** the app icon and the Hoardling name on dark wood, for about a second when the app opens. The installed app's own start screen now uses the same dark colour, so the two blend into each other.
- **Loading screen:** a parchment card with hopping coins, a gold progress bar that follows the real steps (signing in, loading your jars, waking your pet, loading the room's pictures), and rotating tips. On a normal launch it stays up for about two and a half seconds so it can be read. If something fails, it shows the reason and a Try again button.
- **Title screen:** a gold "Hoardling" title over a blurred view of the tavern at the current time of day, with your pet (or its egg) moving in the middle, and an "Enter the tavern" button. Tap anywhere to enter; it rolls up like a scroll. A new player sees all three beasts and a "Begin your hoard" button. It shows once per launch and is skipped for home-screen shortcuts, invite links and notification links.
- **Back to the title screen:** tap the Hoardling name in the top corner, or use the button under Settings → App.
- `supabase/v3.sql`: the database tables, security rules and live updates for the Debt book and the Tavern tab.

### Changed
- **The dragon is lilac now:** one even lavender colour for the head and body, a cream belly, pink wing and ear frills, pink paw pads, bigger deep-indigo eyes, cream head spikes and horns, and a pink fin at the tip of its tail. All 5 stages, all faces and the moving layers were re-rendered. Its egg is now lavender with pink spots and is called the "Amethyst egg".
- New dragons are named Lilac by default instead of Ember. Dragons that already have a name keep it.
- The tab bar has 8 sections: Ledger, Party, Goals, Stats, Debts, Tavern tab, Bestiary and Settings.

### Fixed
- **Phone tab bar is centred:** the selected section now sits in the middle of the strip. Before, it could be squeezed to a sliver at the left edge when the app opened (the strip was measured before it was on screen) or after tapping a tab (the browser scrolled the strip).
- **Arrows stop at the ends:** on Ledger the left arrow is greyed out and does nothing, and on Settings the right arrow does the same. Swiping stops at the ends too, instead of jumping round to the other end.
- **Swiping the tab bar works on phones:** the browser no longer takes over the swipe gesture first.
- **No pull-down refresh:** pulling down at the top of the app no longer reloads it like a website, and the page no longer bounces past its top or bottom edge.

## [1.2.0] - 2026-12-11 (`hoardling-v11`)

The 3D look: every picture in the app is now a Blender render, and the whole interface has a medieval style.

### Added
- **3D art from Blender:** the creatures, eggs, nest, chest (5 fill levels), lute and tavern are rendered from `blender/hoardling.blend` into the new `art3d/` folder.
- **Moving 3D pets:** each creature is rendered as separate layers for all 5 stages, with their positions and pivot points listed in `art3d/parts.js`. Tails wag, dragon and phoenix wings flap, heads tilt (the phoenix's crest sways), and the eyes blink and follow your pointer, all on top of the 3D renders.
- **New tavern:** warm golden light, a candle chandelier, a large arched leaded window, glowing amber side windows, bottle shelves, stacked barrels, hanging herbs, a balcony and a beamed ceiling. Day, dusk and night versions.
- **View outside the window:** hills, pine woods, a village and a castle with flags. There are clouds by day, a sunset sky at dusk, and stars with a moon at night.
- **Phone tab bar:** arrow buttons on each side of the section title, and swiping left or right also changes section. The tabs slide like a carousel: only the open one is sharp and the others are blurred.
- **Scroll unroll:** opening a section unrolls its content like a scroll between two wooden rollers. Cards pop open the same way.

### Changed
- **Lute:** it now stands upright in a wooden stand on the counter, with a shadow under it. It bounces slightly when tapped or while music plays, and no longer tips.
- **One font everywhere:** Pirata One, including the charts. The second font (Nunito) was removed.
- **Medieval look everywhere:** parchment panels with inked double borders, wooden buttons, wax-seal main buttons, and a leather tab strip.
- **Charts:** dashed ink gridlines, a hatched gold fill under the balance line, a wax dot for the latest value, parchment tooltips, hatched wax bars for withdrawal reasons, and gold coins on the challenge grid.
- The "Wanted" poster and the "Next stage" sign moved so they no longer overlap the new room.

### Fixed
- **Phone tabs:** Bestiary and Settings no longer overlap each other.

### Security
- `supabase/v2.sql`: the two helper functions now have a fixed `search_path`, and `hoard_streak` can no longer be called directly by signed-in users. These changes are already applied to the live database (migration `hoardling_v2_tighten`), so this file now matches it.

## [1.1.0] - 2026-12-11 (`hoardling-v8`)

Version 2 of the feature set. The database files for it are `supabase/v2.sql` and `supabase/v2-push.sql`.

### Added
- **Goals and motivation:** savings goal with a banner on the chest and a party celebration, streaks for the party and for each person, the 52-week and 30-day challenges, and 18 badges.
- **Pet care:** Feed (every 4 hours) and Play (every 2 hours), shared by the party. A pet left unfed for a day and a half gets hungry.
- **Contribution split:** when a second person joins, the app asks whether everyone adds the same amount each week or month. The Party tab shows who is done, on track or behind.
- **Comments and reactions** on every ledger entry.
- **Push notifications** for coins in and out, hatching, growing, goals, new members, splits, challenges, comments and reactions, plus evening reminders and a Sunday round-up. Each person chooses what they hear about. This adds the `notify` edge function (`supabase/functions/notify/`) and an hourly pg_cron job.
- **Several jars:** the + button starts or joins another jar, each with its own pet.
- **Money tools:** withdrawal reasons, a Stats tab with charts, CSV export, and a coin counter.
- **Home-screen shortcuts** (Add coins, Feed, Goals, Stats), a compact "Add coins" view, and an unread badge on the app icon.
- **Themes:** match the time of day, match the device, light or night.
- **Sound effects** made in the browser, which can be switched off in Settings.
- **Tavern music:** an original looping tune (`audio/tavern.mp3`) with a music button in the header.
- **Bard's corner:** the music player became a card under the room, with a spinning record, a now-playing line and a tracklist.
- `blender/hoardling.blend` with the 3D models, a new app icon, a badge icon, shortcut icons, store screenshots and a promo banner.

## [1.0.1] - 2026-12-10

### Changed
- `config.js` connected to the live Supabase project.

## [1.0.0] - 2026-12-10

First version.

### Added
- A shared savings jar: log deposits and withdrawals, and everyone in the hoard sees the same jar, ledger and creature live.
- A dragon, dire wolf or phoenix that hatches at 5% of the goal and grows through 5 stages. It blinks, watches your pointer, can be petted, and falls asleep after a quiet week.
- A Party tab with each person's share, an invite code and link, and controls to remove members, leave or delete the hoard.
- Lute music player for songs from your device and for YouTube and Spotify links.
- Guest accounts, with the option to add an email to keep your hoards on a new device.
- Demo mode when `config.js` is empty.
- An installable web app that works offline, ready for PWABuilder to wrap into an Android APK.
- Supabase database with security rules and live updates (`supabase/schema.sql`).

[1.5.0]: https://github.com/ViSarmiento/hoardling/compare/35fa791...HEAD
[1.4.0]: https://github.com/ViSarmiento/hoardling/compare/904c9da...35fa791
[1.3.3]: https://github.com/ViSarmiento/hoardling/compare/3f74e12...904c9da
[1.3.2]: https://github.com/ViSarmiento/hoardling/compare/c2c88df...3f74e12
[1.3.1]: https://github.com/ViSarmiento/hoardling/compare/acf00bf...c2c88df
[1.3.0]: https://github.com/ViSarmiento/hoardling/compare/f68a163...acf00bf
[1.2.0]: https://github.com/ViSarmiento/hoardling/compare/487b705...f68a163
[1.1.0]: https://github.com/ViSarmiento/hoardling/compare/4e53771...487b705
[1.0.1]: https://github.com/ViSarmiento/hoardling/compare/ab4b9da...4e53771
[1.0.0]: https://github.com/ViSarmiento/hoardling/commit/ab4b9da
