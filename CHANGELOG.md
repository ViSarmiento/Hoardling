# Changelog

All notable changes to Hoardling are listed here, newest first. Version numbers follow [Semantic Versioning](https://semver.org): a new feature raises the middle number, a fix raises the last one.

The `sw.js` cache name for each release is in brackets. Raise it whenever app files change, so installed copies update.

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

[1.2.0]: https://github.com/ViSarmiento/hoardling/compare/487b705...HEAD
[1.1.0]: https://github.com/ViSarmiento/hoardling/compare/4e53771...487b705
[1.0.1]: https://github.com/ViSarmiento/hoardling/compare/ab4b9da...4e53771
[1.0.0]: https://github.com/ViSarmiento/hoardling/commit/ab4b9da
