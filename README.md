[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE.md)

# Skyship Trail
> Originally made using a tutorial from [GameDev Academy](https://gamedevacademy.org/js13kgames-tutorial/).

Lead a caravan of skyships to a destination 1,000 miles away. Choose a daily
fuel allocation, feed the active crew, and fight off sky bandits. Encounters
begin with one ship volley, followed by crew combat. At supply docks, trade
food, fuel, and cannons, hire or release crew, and pay for hull repairs and
crew healing. Cargo and other random events are not included yet.

Use Node.js 22.12 or newer:

```sh
npm ci
npm start
npm run build
```

The app entry point is [src/App.jsx](./src/App.jsx).
[Game](./src/classes/Game.mjs) coordinates travel and encounters using the
caravan and combat classes; [Shop](./src/classes/Shop.mjs) handles trades and
repairs. Starting values and encounter probabilities are in
[gameConfig.json](./src/data/gameConfig.json); ship presets are in
[ships.json](./src/data/ships.json).
Each expedition starts with random ship presets worth up to 500 gold, two crew
per ship plus two shared crew, and 10 fuel per ship. Unused fleet budget is
discarded.

## Blog Post
Check out my blog post at [Medium](https://medium.com/p/b699ac212e9b/edit)
