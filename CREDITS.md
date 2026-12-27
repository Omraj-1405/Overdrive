# Credits and asset notes

[Overdrive](README.md) is maintained by [@Omraj-1405](https://github.com/Omraj-1405). AI assistance was used in development, testing, documentation and preparing the gameplay captures. The [gallery](media/README.md) and silent demo use the game renderer. The demo uses scripted inputs and adds track and speed labels.

## Audio

The project owner supplied five audio files. The table links each filename and numeric ID to its matching Pixabay listing. The names are the credits shown on those listings. Where an entry came through freesound_community, the original contributor is included.

| Use | Matching listing | Listed contributor | ID |
|---|---|---|---|
| Engine | [Car Throttle Static](https://pixabay.com/sound-effects/film-special-effects-car-throttle-static-337873/) | TanwerAman | 337873 |
| Drift | [Chrysler LHS tire squeal 03](https://pixabay.com/sound-effects/city-chrysler-lhs-tire-squeal-03-04-25-2009-7154/) | audible-edge via freesound_community | 7154 |
| Nitro | [Nitro Activation](https://pixabay.com/sound-effects/film-special-effects-nitro-activation-48077/) | strexet via freesound_community | 48077 |
| Collision | [Car Accident with Squeal and Crash](https://pixabay.com/sound-effects/city-car-accident-with-squeal-and-crash-6054/) | HoBoTrails via freesound_community | 6054 |
| Music | [Car Driving Auto](https://pixabay.com/sound-effects/musical-car-driving-auto-654618/) | GR0ZA | 654618 |

The listings reference the [Pixabay Content License](https://pixabay.com/service/license-summary/). Review the [full terms](https://pixabay.com/service/terms/) before reusing the audio. The music listing is marked **Content ID registered**. The demo is silent.

The filename matches document likely sources. The original download receipts and license certificates were unavailable for independent verification. [Audio checks](tests/assets.cjs) compare the embedded files to the supplied recordings using SHA-256. Those checks establish whether the files changed. They cannot establish ownership or permission.

## Reuse

The recordings are embedded in the playable game. For separate use, visit the source listings and check the applicable terms directly. This repository does not grant a separate license to redistribute the recordings or a general license to reuse the code.
