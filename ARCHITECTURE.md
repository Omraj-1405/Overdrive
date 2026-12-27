# How Overdrive works

Start with [game.html](src/game.html) for the layout and script order. The game uses plain browser scripts that share one scope. [build.cjs](build.cjs) checks the order and JavaScript syntax, then inlines the scripts and styles into [index.html](index.html). The build takes the five audio recordings from the existing HTML. Keep that file when you rebuild.

## From a steering input to a frame

1. [game.js](src/game.js) reads the keyboard, touch controls or gamepad. Each animation frame adds elapsed time to an accumulator. The game advances one simulation step for each 1/120 of a second available, then draws the result.
2. [race.js](src/race.js) updates the player, rival cars, impacts, particles, camera and race order. The car's `s` is distance along the road in metres, `x` is the sideways offset and `v` is speed in metres per second. Multiply by 3.6 for km/h.
3. [road.js](src/road.js) converts those coordinates into 3D positions and streams nearby scenery in sections. [engine.js](src/engine.js) draws the scene in WebGL 2. [car.js](src/car.js) supplies vehicle shapes and [interior.js](src/interior.js) draws the cockpit.
4. The adaptive graphics setting checks frame rate over short intervals and adjusts render resolution. The physics step stays the same. A long interruption is capped at 125 ms of catch-up per frame.

## Passing and guardrails

A gap beside an opponent can close before the driver reaches it. [rivals.js](src/rivals.js) looks 0.7 seconds ahead when checking a passing lane. It considers lateral motion and cars coming up from behind. When the driver commits, the target stays stable for 1.15 seconds. Drivers limit their closing speed while still behind the car ahead.

A shallow scrape costs speed. A faster hit into the barrier can start a wreck. The speed loss is capped at low speed so the car can accelerate away from the rail. [traffic.cjs](tests/traffic.cjs) checks this and runs nine races using only the accelerator. This catches an easy wall-riding win on the sampled tracks. It cannot establish the right difficulty for every driver.

## Crash recovery

Edit `CRASH_SETTINGS` at the top of [race.js](src/race.js). All times are in seconds. The default sequence is measured from impact.

| Time | What the player sees |
|---|---|
| 0 to 0.5 s | Camera shake and sparks. The action runs at quarter speed while the race clock continues. |
| 0 to 2.5 s | The wreck slides to a stop. The game ignores driving inputs and further impacts during the wreck. |
| 2.5 to 4.5 s | A clean car blinks in a recovery lane with collision protection. Acceleration returns progressively. |

Pausing stops both clocks. Restarting clears the crash state. The slow-motion period is part of the 2.5 seconds.

## Saves and sound

| Browser storage key | Module and purpose |
|---|---|
| `overdrive.horizon.live.v1` | [Career](src/career.js) stores progress, garage and preferences. |
| `overdrive.avatar.profiles.v1` | [Avatar](src/avatar.js) stores up to three drivers. Their names and portraits are separate, but they share career progress. |
| `overdrive.audio.v1` | [Audio](src/audio.js) handles sound preferences, loop points and playback. |

A downloaded copy and the hosted site can have separate browser storage. Export progress before switching. [pages.js](src/pages.js) opens the separate online edition only when the player follows the link. This repository contains the static solo game.

## Test a change

With Node.js 22 or newer, run these commands from the project root after editing the source.

```sh
node build.cjs
node tests/run.cjs
```

Run `node build.cjs --check` to compare the source and published page without writing anything. [The test runner](tests/run.cjs) also checks progression across 44 event finishes, 50 car models, a simulated opening race, opponent spacing, crash timing, sound handling and the fingerprints of the five recordings.

The tests simulate browser APIs. Event completion checks place the car near the finish to exercise rewards and unlocks. They do not drive 44 complete races or measure GPU performance.

### Browser checks before a release

- Open `index.html` on desktop, start Pacific Rush and switch through all four cameras. Test braking, drift, nitro, mute and pause.
- Brush a rail, then hit it at speed from an angle. Pause during the wreck, resume and check recovery. Repeat and restart during the slide.
- On a phone, rotate to landscape, steer with touch and try the cockpit wheel. Check that the menus remain reachable.
- Save a driver and finish an event. Reload, check the selected portrait and career progress, then test a backup in a separate browser profile.
- Play a race with sound enabled after the first tap. Listen for loop seams, check the impact sound and confirm that pause quiets the engine.
