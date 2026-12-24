# TODO
Mechanics come first.
Checked items describe what the game currently does; unchecked items are work or decisions still to be made, not promises about the final design.
Keep the game classes focused, legible, and well-commented where the rules or algorithms need explanation.

## Voyage and game state
- [x] Start with a randomly selected fleet within a 500-gold ship budget, two crewmates per ship plus two shared crewmates, and fuel for each ship.
	- [ ] Stretch: Let players buy ships and supplies for their starting fleet.
- [x] Track days, distance, food, fuel, and gold for the caravan.
- [x] Offer useful fleet speed/fuel allocations; the slowest active ship limits fleet speed.
- [x] Consume fuel and food for active crew when advancing a day.
- [x] Win upon reaching the destination; end the voyage on defeat or when supplies cannot support another day.
	- [ ] Implement a way to discard ships and crewmates, to manage supplies.
		This will mark them as "destroyed" or "dead".
- [x] Block departure while an encounter is unresolved or required resources are unavailable; allow a new expedition after the game ends.
- [ ] Decide how players should recover when a selected fuel allocation is no longer valid after a fleet change.
- [ ] Review starting resources, travel costs, encounter rates, and the destination distance together for a balanced voyage.
- [ ] Walk through win, defeat, depleted supplies, and encounter transitions, including the order in which those outcomes take priority.

## Caravan, ships, and crew
- [x] `Caravan` groups ships and crew, tracks shared supplies, calculates food consumption, and finds fleet speed options.
- [x] `Skyship` tracks hull, speed, cannons, crew capacity, and active,
	destroyed, or sold status.
- [x] `Crewmate` tracks health, attack, and active, dead, or released status.
- [x] Ship presets define different speeds, hulls, weapons, and capacities.
- [ ] Crew presets define different health, and attack.
- [ ] Define how crew can move between ships and what happens to their assignments when a ship is lost or sold.
	- [ ] Handle what happens when a ship cannot be manned by at least one crewmate. (It gets destroyed.)
- [ ] Decide whether buying and selling ships belongs in the voyage; sold-ship state exists, but there is no ship trade.
	- [ ] We will add ships to the shop later.
- [ ] Decide whether cargo, item weight, plating, and ship load limits should affect play; related data exists but those mechanics are not implemented.
	- [ ] Weight is a stretch challenge, we likely won't manage it.
	If that is the case, we will have to deprecate weight stats.
- [ ] Review class invariants and validation for health, capacities, speed, resources, and state transitions.

## Encounters and combat
- [x] Roll for bandit attacks and supply docks after travel; reaching the destination takes priority.
- [x] Resolve an attack with one simultaneous ship volley followed by crew combat; destroyed ships lose their active crew.
- [x] Resolve crew combat in simultaneous-damage melee rounds until one or neither side has active crew.
- [ ] Decide whether combat should offer choices beyond fighting and whether ship combat should use more than one volley.
- [ ] Define rewards, losses, and other consequences of encounters.
- [ ] Design and implement non-combat random events; the event data is not currently used by the game.
- [ ] Review combat edge cases, including empty forces, simultaneous defeat, and configurations that cannot deal damage.

## Supply docks
- [x] Buy and sell food, fuel, and cannons; hire and release crew.
- [x] Repair active ships and heal active crewmates for gold, up to maximum HP.
- [x] Check resources, gold, active targets, and relevant capacities before transactions; check voyage viability when leaving.
- [ ] Review prices, trade quantities, and the availability of gold over a complete voyage.
- [ ] Decide whether docks should offer additional services or inventory, such as ship trading, cargo, or plating.

## Class quality and integration
- [ ] Keep voyage rules in game classes and presentation concerns in the UI; clarify responsibilities when adding new mechanics.
- [ ] Keep comments focused on non-obvious rules and algorithms, and update them when behavior changes.
- [ ] Review configuration and data for unused or duplicated values before relying on them for new mechanics.
- [ ] Keep reducer state copying and action handling consistent with changes to game classes and encounter state.

## UI/UX (later)
- [x] Show voyage and ship status, encounter actions, a voyage log, and restart controls.
- [ ] Improve how players inspect individual crew and their stats.
- [ ] Revisit wireframes, presentation, accessibility, and overall polish once the core mechanics are settled.
