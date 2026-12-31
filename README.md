[![Overdrive Horizon · Play the browser racing game](media/overdrive.jpg)](https://omraj-1405.github.io/Overdrive/)

<p align="center">
  <strong><a href="https://omraj-1405.github.io/Overdrive/">Play Overdrive</a></strong> &nbsp; · &nbsp;
  <a href="https://omraj-1405.github.io/Overdrive/media/lap.mp4">Watch the original demo</a> &nbsp; · &nbsp;
  <a href="ARCHITECTURE.md">How it works</a> &nbsp; · &nbsp;
  <a href="CREDITS.md">Credits</a>
</p>

# Overdrive

A 3D arcade racer built with JavaScript, WebGL 2 and the Web Audio API. Draft behind a rival to charge nitro, take the inside line, then boost past on the straight. The full solo game runs from one HTML file with no account or installation.

**First challenge** &nbsp; Start Career on Pacific Rush. Finish in the top four to advance, reach 220 km/h for the mission bonus and take first place to unlock the Vector RS.

| Pacific Rush · Chase camera | Neon Heights · Cockpit |
|---|---|
| [![Orange sports car chasing the field across the coastal bridge](media/chase.jpg)](media/chase.jpg) | [![The cockpit at 274 km/h among the lights of Neon Heights](media/cockpit.jpg)](media/cockpit.jpg) |

[View the complete gallery](media/README.md)

## Try the graphics update

[![Rain on Tokyo Shibuya Nights, with traffic and neon signs reflected in the road](media/rain.jpg)](media/rain.jpg)

Choose **Sprint** and open **Tokyo Shibuya Nights** to see wet roads, tyre spray and the light change at tunnel entrances. Press **C** to cycle through four cameras. On **Pacific Rush**, look across the bay for the observation wheel and sailboats.

**Settings → Graphics** offers three options. High enables local reflections on wet roads. Adaptive reduces effects and resolution when frames take longer to draw. Performance keeps the road lighting and skips the extra camera. Turn off motion to stop the spray and moving clouds.

## Get on the grid

Select **Start Race** for Career, **Sprint** for one lap or **Free Drive** to explore without opponents. **Laps** lets you pick the distance. **Endurance** runs for ten laps.

| Action | Keyboard | Gamepad |
|---|---|---|
| Accelerate / brake | W / S or ↑ / ↓ | RT / LT |
| Steer | A / D or ← / → | Left stick |
| Drift | Shift while steering | X while steering |
| Nitro | Space | A |
| Change camera | C | Y |
| Pause / resume | Esc | Start |

On a phone, turn the screen sideways and use the touch controls. In cockpit view you can drag the wheel. Press **F** for full screen or **M** to mute on desktop.

- **Garage** lets you tune performance, choose paint and change body kits. Spend race credits or win cars at career milestones.
- **Profile** has three local driver slots. Changing the portrait updates the dashboard. The slots share one career on this browser.
- **Sound** has separate master and music sliders. The five recordings are built in. You can preview replacements and save a customised HTML copy.

**Saves and online play** &nbsp; Solo progress stays in this browser. Use the credits button to export a career backup before changing devices or clearing site data. **Race a Friend** opens a [separate hosted game](https://overdrive-horizon-live-26.newcrust512.chatgpt.site/) for private races and cloud saves. It can require sign-in and run a different version. GitHub Pages serves the solo edition.

## Run and develop locally

[Download the repository](https://github.com/Omraj-1405/Overdrive/archive/refs/heads/main.zip), extract it and open `index.html` in a browser with WebGL 2. Use **Settings → Graphics → Performance** if the frame rate is low.

To change the game, use Node.js 22 or later. There are no packages to install.

```sh
git clone https://github.com/Omraj-1405/Overdrive.git
cd Overdrive
node tests/run.cjs
```

Edit the files in [src](src), run `node build.cjs`, then rerun the tests. Commit the source and the rebuilt `index.html` together. Keep the existing HTML file because it also holds the five audio recordings.

## Inside the game

| Start here | What to look for |
|---|---|
| [Road generation](src/road.js) and [renderer](src/engine.js) | How a short list of coordinates turns into a closed 3D circuit |
| [Driving and crashes](src/race.js) | How the 120 Hz simulation distinguishes a scrape from a wreck |
| [Opponent decisions](src/rivals.js) | How a rival checks for traffic approaching from behind before passing |
| [Career](src/career.js) and [profiles](src/avatar.js) | Rewards, unlocks, backup validation and layered SVG portraits |
| [Audio](src/audio.js) | How engine pitch follows speed and throttle, and how loops blend at the seam |

Read the [engineering notes and test guide](ARCHITECTURE.md) or [report a reproducible bug](https://github.com/Omraj-1405/Overdrive/issues/new). Include the route, mode, difficulty, browser and controls you used.

Maintained by [@Omraj-1405](https://github.com/Omraj-1405). Developed with AI assistance. See [credits and asset sources](CREDITS.md).
