# Gravebound

A dark fantasy survivor game for the browser. Your weapons strike on their own. You keep moving, gather souls, and build them into something terrible.

- **Five stages**, each with its own enemies and bosses, ending with Morwen, the Last Queen
- **Ten weapons**, each with five levels and an evolved form
- **Twelve relics** that change your health, speed, damage and more during a run
- **Chests** that hold an upgrade or mend your wounds
- **Blessings**, bought with grave coins and kept forever

It is plain HTML, CSS and JavaScript. There is nothing to install or build, and all art and sound is made in code.

## Play

Open `index.html` in a browser.

| | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrow keys | Drag anywhere |
| Pick a card | 1, 2, 3 | Tap |
| Pause | Esc or P | Pause button |
| Sound | M | In the pause menu |

### Full screen on iPhone and iPad

The game has to be online first (see below). Open it in Safari, tap **Share**, then **Add to Home Screen**, and start it from its icon. The Home Screen version keeps its own progress, separate from Safari.

## Put it online with GitHub Pages

1. In the repository, open **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Pick the `main` branch and the `/ (root)` folder, then save.

The address appears on that page after a minute or two.

## Change the game

| File | What is in it |
|---|---|
| `js/weapons.js` | Weapons, their levels and evolutions |
| `js/data.js` | Stages, enemies, bosses, relics, blessings, chests and difficulty |
| `js/game.js` | The rules: movement, combat, spawning, upgrades |
| `js/render.js` | All drawing |
| `js/sound.js` | Sound effects |
| `js/ui.js` | Menus, saved progress, controls and the main loop |
| `original/` | Original mode: the first version of the game, with its own copy of these files and its own saved progress |
| `tools/bot.js` | A bot that plays the campaign, for testing balance |
| `tools/serve.ps1` | A small local web server for Windows, at `http://localhost:8123` |

To add an extra weapon, copy an entry in `js/weapons.js`, add its id to `HERO_WEAPONS` in `js/data.js`, and give it two builds in `EXTRA_BUILDS`.
