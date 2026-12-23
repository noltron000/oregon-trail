[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE.md)

# Skyship Trail
> Originally made using a tutorial from [GameDev Academy](https://gamedevacademy.org/js13kgames-tutorial/).

The React trail game and the Salvation skyship prototype now share one web app.
Advance one day at a time, feed the crew, power the reactor with fuel
crystals, and reach 1,000 miles without losing the crew, provisions, fuel, or
hull plating. The default reactor setting takes about seven turns; reactor
settings range from a 14-turn trip at low output to a 3-turn trip at full power.
Higher output travels farther each day but consumes fuel faster.

The supply dock retains the trail game's food trades and adds fuel, cannons,
plating, and crew recruitment. New crew consume food and add weight. Set reactor
output from one to six cores per day; higher output travels farther each day.
Cargo weight must stay within the ship's capacity.
Selling supplies reduces cargo weight and raises gold.
Dock sales pay less than purchases cost; selling starting cannons can help fund
the supplies needed for a long journey.

Use Node.js 22.12 or newer:

```sh
npm ci
npm start
npm test
npm run build
```

The app entrypoint is [src/App.jsx](./src/App.jsx). The title and game views
share the `/` route; starting a new game switches views without changing the URL.
Components, a game-state reducer, game logic, styles, and tests live under `src/`.
Tests use the `.test.mjs` suffix.
The current game brings forward the original trail game's travel, cargo, supply,
and random encounter concepts in a turn-based skyship setting. Encounters retain
the original stat-change, shop, and attack event types while using ship resources
and React's reducer and modal APIs.

The ship configuration and Salvation starting inventory live in
[src/game/configuration.mjs](./src/game/configuration.mjs) and
[src/game/initialize.mjs](./src/game/initialize.mjs). The ship simulation and objective
checks are plain modules consumed by React's `useReducer`; there are no blocking prompts or
recursive browser game loops. Random events can change ship resources, open the
supply dock, or trigger a pirate attack where the crew can fight or run away.
Every sailing turn triggers a random event. Supply docks are not guaranteed, so
the reduced starting provisions make resupply an important part of survival.
The voyage log keeps the 30 most recent encounter and dock updates. If too few
provisions remain to feed the crew for another day, the expedition ends unless
the ship can resupply at a dock.

### Standalone game logic
[Game](./src/game/Game.mjs) owns the voyage rules, not UI visibility or React
actions. Construct it with a [Skyship](./src/game/Skyship.mjs), then call
`advanceDay({chance, selection, variation})`, `leaveDock()`,
`resolveAttack(choice, roll)`, `tradeSupplies(resource, buying)`, `hireCrew()`,
or `setReactor(cores)` directly. These methods mutate the game without returning
a value; inspect its properties or call `serialize()` afterward.
Random rolls are supplied by the caller so voyages can be reproduced.
An unresolved encounter pauses sailing; docks must be left and attacks resolved
before another day can advance. Finished expeditions cannot resume.
`serialize()` returns voyage state with ship state nested under `skyship`, without
modal visibility.
The React reducer translates actions into these methods, and the dialogue
component derives its visibility from the encounter and expedition status.

## Blog Post
Check out my blog post at [Medium](https://medium.com/p/b699ac212e9b/edit)
