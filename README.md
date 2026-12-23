# Lantern Rain

**[Play Now — Lantern Rain on GitHub Pages](https://odya.github.io/lanternrain/)**

[Original version (backup)](https://lantern-rain-han.leaflesssunbird8.chatgpt.site/)

A cosy, endless rainy-neighbourhood survival game starring a little raccoon. Collect food scraps, avoid pest-control catchers and rain hazards, warm up on porches, and defeat bosses. Your best snack count is saved locally in your browser.

## Controls

| Action | Controls |
|---|---|
| Move | WASD / arrow keys, right click a destination, or tap on touch screens |
| Fart boost | Space, or the boost button |
| Claw attack | Left click toward an enemy, E, or the attack button; nearby enemies are automatically attacked too |
| Pause / resume | Escape or the Pause button |
| Volume | Master volume slider; hover the speaker to temporarily mute, click to toggle |
| Level-up navigation | WASD / arrows (or click/tap a card to highlight) |
| Confirm upgrade | Enter or Confirm selection button |
| Restart | Restart button |

Collect snacks and defeat catchers for experience. Find power-ups, avoid getting caught, and keep your warmth above zero.

## Ability evolutions

The game pauses completely while you choose an upgrade. Use WASD to move between options and Enter to confirm before the chase resumes. At player level 6 or higher, reach both required ranks to unlock a special evolution on a level-up. Eligible evolutions are prioritized in the upgrade choices.

| Evolution | Requirements | Effect |
|---|---|---|
| Stinkstorm | Extra stinky 3 + Sharp little claws 2 | Boost shockwave and larger lingering fart clouds |
| Whisker Whirl | Sharp little claws 3 + Quick paws 2 | Faster, wider claw attacks that can hit every nearby enemy |
| Trash Tornado | Snack sense 3 + Quick paws 2 | Draws scraps in and bursts damaging debris every 3 seconds |
| Toastie Armor | Fluffy lining 3 + Snack sense 2 | More warmth from snacks, reduced contact damage and no cold movement penalty |

Build combinations within a run; restarting resets your abilities.

## Future changes

Keep `main` as the stable public version. Test improvements locally or on a separate branch, then commit and merge after checking gameplay. GitHub Pages republishes changes to the configured branch. Major changes should be approved before publication. The commit history preserves earlier working versions.

## Run or deploy

This is a self-contained static HTML, CSS and JavaScript game. No packages, build tools, API keys or backend are required. The game draws its original graphics using Canvas and generates its rain and sound effects using Web Audio.

Serve the repository root with a static file server, for example `python -m http.server 8000`, and open http://localhost:8000 in a browser.

On GitHub Pages, select **Settings → Pages → Deploy from a branch → main → / (root) → Save**. All asset URLs are relative to this directory, so they also work at a repository subpath. The Play Now link above points to the GitHub Pages deployment; the original site remains a backup.

## Music credits

- [Wonderful](https://www.scottbuckley.com.au/library/wonderful/) by Scott Buckley.
- [Goliath](https://www.scottbuckley.com.au/library/goliath/) by Scott Buckley (excerpt).
- Both tracks are credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and level-adjusted for the game.

The original on-screen credits are preserved. No additional license for the original game code or artwork is assumed by publishing the repository.
