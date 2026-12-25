# Lantern Rain — After Hours

**[Play Now — free on GitHub Pages](https://odya.github.io/lanternrain/)**

A tiny raccoon, a sprawling park, and one long rainy night. Explore wide forest meadows and winding trails across nine connected districts, defeat increasingly dangerous hunters and pick up the trash they drop, discover ability evolutions, and survive as long as possible. Bosses drop coins that you can collect and spend on purely cosmetic character customisations.

## Controls

| Action | Controls |
|---|---|
| Move | WASD / arrow keys; right-click a destination or tap on touch screens |
| Fart boost | Space or the boost button |
| Claw attack | Left-click toward an enemy, E, or the attack button; nearby enemies are automatically attacked too |
| Pause / resume | Escape or Pause |
| Level-up navigation | WASD / arrows; click or tap a card to highlight |
| Confirm upgrade | Enter or Confirm selection |
| Volume | Master volume slider; hover the speaker to temporarily mute or click to toggle |
| End run and return to menu | Home |

## How to survive

- Explore new districts in the scrolling world and watch your minimap. Six spirit glades (diamond markers) grant one-time blessings: a temporary fighting familiar, a moonstone shield and shockwave, or bonus speed and experience. Flowers and ferns are non-blocking decoration.
- Defeat hunters to drop trash; collect the scraps for experience and a little health. There are no ambient scraps or passive cold damage.
- Wave-one scouts can be defeated in a single claw hit. Later hunters scale their HP with wave, level and the offensive ability build at the time they spawn; bosses remain tougher. Every wave brings faster, more numerous hunters, including several boss types. Hunters are solid bodies that can surround or trap the raccoon. Use claws and boost strategically to clear an escape route. Scattered trees, boulders, hedges, logs and ponds block movement, but the wider meadows leave generous escape routes. Decorative rain and lamps do not affect health.
- Level up to strengthen abilities. Some compatible combinations unlock powerful evolutions; the upgrade cards show their effects and requirements when available. The action freezes while you make your choice.
- Static Paws (long-range lightning) and Bottle-cap Brigade (spinning projectiles) grow in damage and range with ranks. Rare turquoise vacuum cleaners have a 0.8% drop chance from regular hunters and 8% from bosses, provided there is no existing vacuum and the 45-second drop cooldown is clear. They disappear after 75 seconds. Walk over one to pull all scattered trash across the map to you.
- New forest weapons: Acorn Barrage launches projectiles (Starfall Acorns + Static Paws); Foxfire Lantern creates burning fields (Ghostlight Grove + Pocket Lantern); Bramble Trail plants damaging seeds as you move (Bramble Stampede + Quick Paws); Moonbeam fires a piercing beam (Lunar Eclipse + Bottle-cap Brigade). Each has five ranks and a unique evolution.
- Maxed-out abilities and unlocked evolutions never appear again as upgrade options. Bonus healing, experience and cosmetic coins fill otherwise empty slots; a fully completed build gets a Max build reward screen.
- After wave 7 the hunters scale more aggressively, resist repeated stuns and send more armored wardens and net specialists. Bosses begin using telegraphed net attacks from wave 6. Dodge the marked circles or boost through them. After wave 8, healing from scraps has a recovery budget and passive lantern healing/shields become weaker. Keep moving and use the forest blessings and active abilities to survive.
- Collect dropped boss coins to unlock and equip separate animals, coats, hats, sunglasses, shoes and fur colours in the Wardrobe. Preview any item for free, then choose Buy & equip. All purchases are cosmetic; no item changes gameplay stats. Existing outfit purchases carry over.
- The leaderboard ranks your best ten runs using survival time, collected trash, boss defeats and exploration. Coins, outfits, settings and scores are saved in your browser. The leaderboard is **local**, not shared between devices or players.

## Development and hosting

This is a self-contained, free static HTML, CSS and JavaScript game. No packages, build system, API keys or backend are required. Graphics use Canvas; the audio combines credited music with Web Audio sound effects and rain.

Serve the repository root with a static file server, e.g. `python -m http.server 8000`, and open http://localhost:8000.

GitHub Pages deploys the `main` branch from the root directory. All asset paths are relative. Make changes on a branch, test, then merge to main after approval for major changes. The commit history preserves earlier versions.

The [original ChatGPT-hosted game](https://lantern-rain-han.leaflesssunbird8.chatgpt.site/) remains a separate backup.

## Music credits

- **Quiet Drive — Lantern Rain Mix** is an original neo-soul/synth instrumental generated with Cadence's groove maker and arranged, equalized and mastered for Lantern Rain. Cadence sound sources and their licences are credited in [Cadence's CREDITS.md](https://github.com/woeman/cadence/blob/main/CREDITS.md). Recorded sound sources include GeneralUser GS (S. Christian Collins), Splendid Grand Piano, VCSL and VSCO 2 (Versilian Studios), Karoryfer Lecolds, D. Smolken and jRhodes3d (Jeffrey Learman; CC BY 4.0).
- **Moonlit Forest** and **Mischief Chase** are original instrumental tracks generated for Lantern Rain and edited for looping. Exploration starts with Quiet Drive and alternates with Moonlit Forest; the game crossfades into Mischief Chase when a boss closes in.
- The earlier tracks, Wonderful and Goliath by Scott Buckley ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), remain in the version history.

The original game code and artwork are preserved in the repository history.
