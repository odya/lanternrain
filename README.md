# Lantern Rain

**[Play Now — original free browser game](https://lantern-rain-han.leaflesssunbird8.chatgpt.site/)**

A cosy, endless rainy-neighbourhood survival game starring a little raccoon. Collect food scraps, avoid pest-control catchers and rain hazards, warm up on porches, and defeat bosses. Your best snack count is saved locally in your browser.

## Controls

| Action | Controls |
|---|---|
| Move | WASD / arrow keys, or click or tap a destination |
| Fart boost | Space, or the boost button |
| Claw attack | E, or the attack button; nearby enemies are automatically attacked too |
| Pause / resume | Escape or the Pause button |
| Volume | Master volume slider; hover the speaker to temporarily mute, click to toggle |
| Restart | Restart button |

Collect snacks and defeat catchers for experience. Find power-ups, avoid getting caught, and keep your warmth above zero.

## Run or deploy

This is a self-contained static HTML, CSS and JavaScript game. No packages, build tools, API keys or backend are required. The game draws its original graphics using Canvas and generates its rain and sound effects using Web Audio.

Serve the repository root with a static file server, for example `python -m http.server 8000`, and open http://localhost:8000 in a browser.

On GitHub Pages, select **Settings → Pages → Deploy from a branch → main → / (root) → Save**. All asset URLs are relative to this directory, so they also work at a repository subpath. Once Pages publishes, replace the Play Now link above with the verified Pages URL and keep the original site as a backup.

## Music credits

- [Wonderful](https://www.scottbuckley.com.au/library/wonderful/) by Scott Buckley.
- [Goliath](https://www.scottbuckley.com.au/library/goliath/) by Scott Buckley (excerpt).
- Both tracks are credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and level-adjusted for the game.

The original on-screen credits are preserved. No additional license for the original game code or artwork is assumed by publishing the repository.
