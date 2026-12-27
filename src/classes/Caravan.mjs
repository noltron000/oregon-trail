import Crewmate from './Crewmate.mjs'
import Skyship from './Skyship.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}
import ships from '../data/ships.json' with {type: 'json'}

const FOOD_RATE = 3

const sortPreferredShips = (ships) => ships.slice().sort((a, b) => b.hp - a.hp)
const sortPreferredCrewmates = (crew) => crew.slice().sort((a, b) => {
	const score = (crewmate) => crewmate.attack * crewmate.hp * (crewmate.hp / crewmate.maxHp)
	return score(b) - score(a)
})

class Caravan {
	/**
	 * @param {object} [options]
	 * ---
	 * @param {Skyship[]} [options.fleet]
	 *
	 * @param {number} [options.gold]
	 * @param {number} [options.food]
	 * @param {number} [options.fuel]
	 *
	 * @param {number} [options.days]
	 * @param {number} [options.distance]
	 */
	constructor({
		fleet = [],

		gold = 0,
		food = 0,
		fuel = 0,

		days = 0,
		distance = 0,
	} = {}) {
		this.fleet = fleet

		this.gold = gold
		this.food = food
		this.fuel = fuel

		this.days = days
		this.distance = distance
	}

	serialize() {
		return {
			fleet: this.fleet.map((ship) => ship.serialize()),

			gold: this.gold,
			food: this.food,
			fuel: this.fuel,

			days: this.days,
			distance: this.distance,
		}
	}

	copy() {
		return new Caravan({
			...this.serialize(),
			fleet: this.fleet.map((ship) => ship.copy()),
		})
	}

	static generateNewCaravan(gold = 500) {
		if (!Number.isFinite(gold) || gold < 0) {
			throw new RangeError('Fleet budget must be a nonnegative finite number.')
		}

		const {
			crew,
			food,
			crewPerShip,
			fuelPerShip,
			gold: startingGold,
		} = config.initial

		const shipOptions = Object.values(ships).flat().map((options) => {
			const price = Math.ceil(new Skyship(options).calculateValue())
			return {options, price}
		})
		const fleet = []
		let budget = gold
		while (true) {
			// Determine which ships are affordable...
			const affordableOptions = shipOptions.filter(({price}) => (price <= budget))
			if (affordableOptions.length === 0) break

			// Chose a random affordable ship.
			const chosenShip = affordableOptions[Math.floor(Math.random() * affordableOptions.length)]
			const crew = Array.from({length: crewPerShip}, () => new Crewmate())

			// Create a new ship based on the chosen preset.
			const ship = new Skyship({
				...chosenShip.options,
				crew: crew,
			})

			fleet.push(ship)
			budget -= chosenShip.price
		}

		if (fleet.length === 0) throw new RangeError('The caravan budget cannot afford a single ship.')

		for (let index = 0; index < crew; index++) {
			const available = fleet.filter((ship) => (ship.crew.length < ship.maxCrew))
			if (available.length === 0) throw new RangeError('Fleet does not have enough crew capacity.')
			available[index % available.length].crew.push(new Crewmate())
		}

		const startingFuel = fuelPerShip * fleet.length + 10

		return new Caravan({
			fleet,
			food,
			fuel: startingFuel,
			gold: startingGold
		})
	}

	/* Party Getter: Obtains all crew members on all ships in this Caravan. */

	get partyMembers() {return this.fleet.flatMap((ship) => (ship.crew))}

	get activePartyMembers() {return this.partyMembers.filter((crewmate) => (crewmate.active))}
	get lostPartyMembers() {return this.partyMembers.filter((crewmate) => (crewmate.dead))}
	get abandonedPartyMembers() {return this.partyMembers.filter((crewmate) => (crewmate.abandoned))}
	get soldPartyMembers() {return this.partyMembers.filter((crewmate) => (crewmate.sold))}

	/* Ship Getters */

	get activeShips() {return this.fleet.filter((ship) => (ship.active))}
	get lostShips() {return this.fleet.filter((ship) => (ship.destroyed))}
	get abandonedShips() {return this.fleet.filter((ship) => (ship.abandoned))}
	get soldShips() {return this.fleet.filter((ship) => (ship.sold))}

	/* Management Methods */

	moveCannon(ship, targetShip) {
		// Validate inputs...
		if (!this.activeShips.includes(ship)) throw new TypeError('Select an active ship.')
		if (!this.activeShips.includes(targetShip)) throw new TypeError('Select an active ship.')
		if (ship === targetShip) throw new RangeError('Select a different destination ship.')
		if (ship.cannons < 1) throw new RangeError('Not enough cannons.')
		if (targetShip.cannons >= targetShip.maxCannons) throw new RangeError('Not enough cannon capacity.')

		// Adjust cannon counts.
		ship.cannons -= 1
		targetShip.cannons += 1
	}

	moveCrewmate(ship, crewmate, target) {
		// Validate inputs...
		if (!this.activeShips.includes(ship)) throw new TypeError('Select an active ship.')
		if (!this.activeShips.includes(target)) throw new TypeError('Select an active ship.')
		if (!ship.crew.includes(crewmate) || !crewmate.active) throw new TypeError('Select an active crewmate.')
		if (ship === target) throw new RangeError('Select a different destination ship.')
		if (target.activeCrew.length >= target.maxCrew) throw new RangeError('Not enough crew capacity.')

		// Execute splice and move crewmate.
		ship.crew.splice(ship.crew.indexOf(crewmate), 1)
		target.crew.push(crewmate)
	}

	vacateShip(ship, preview = true) {
		if (!this.activeShips.includes(ship)) throw new TypeError('Select an active ship.')
		const destinations = sortPreferredShips(this.activeShips.filter((other) => other !== ship))
		const capacity = destinations.reduce((total, target) => total + Math.max(0, target.maxCrew - target.activeCrew.length), 0)
		const crew = sortPreferredCrewmates(ship.activeCrew)
		const retained = crew.slice(0, capacity)
		const remainingCrew = crew.slice(capacity)

		const crewMoves = []
		const remainingCapacity = new Map(destinations.map((target) => [target, Math.max(0, target.maxCrew - target.activeCrew.length)]))
		const assign = (target) => {
			crewMoves.push({crewmate: retained.shift(), target})
			remainingCapacity.set(target, remainingCapacity.get(target) - 1)
		}
		for (const target of destinations) {
			if (retained.length && target.activeCrew.length === 0 && remainingCapacity.get(target) > 0) assign(target)
		}
		for (const target of destinations) {
			while (retained.length && remainingCapacity.get(target) > 0) assign(target)
		}

		let remainingCannons = ship.cannons
		const cannonMoves = destinations.map((target) => {
			const amount = Math.min(remainingCannons, Math.max(0, target.maxCannons - target.cannons))
			remainingCannons -= amount
			return {target, amount}
		}).filter(({amount}) => amount > 0)
		if (!preview) {
			for (const {crewmate, target} of crewMoves) {
				this.moveCrewmate(ship, crewmate, target)
			}
			for (const {target, amount} of cannonMoves) {
				ship.cannons -= amount
				target.cannons += amount
			}
		}
		return {crewMoves, cannonMoves, remainingCrew, remainingCannons}
	}

	abandonShip(ship) {
		const {remainingCrew} = this.vacateShip(ship)
		if (remainingCrew.length > 0 && remainingCrew.length >= this.activePartyMembers.length) {
			throw new RangeError('Cannot abandon the last active crewmate.')
		}
		this.vacateShip(ship, false)
		for (const crewmate of remainingCrew) ship.abandonCrewmate(crewmate)
		ship.abandoned = true
	}

	/* Game Algorithm Methods */

	calculateFoodConsumption() {
		return this.activePartyMembers.length * FOOD_RATE
	}

	/*
	 * Find the best fleet speed for each useful total fuel count.
	 * Omit fuel counts that cannot improve on a cheaper allocation.
	 */
	calculateFleetSpeedOptions() {
		const speeds = {}
		const fleet = this.activeShips
		if (fleet.length === 0) {
			return speeds
		}

		// Start each ship at one fuel, tracking allocations without changing ship state.
		const allocations = fleet.map((ship) => {
			return {
				ship: ship,
				fuel: 1,
				speed: ship.calculateSpeed(1),
			}
		})

		let totalFuel = allocations.length
		let previousSpeed = -Infinity

		// Each pass evaluates the current total fuel count, then increases fuel
		// only on ships that must accelerate for the fleet to go faster.
		while (true) {

			// Fleet speed at this fuel count is the slowest ship's speed.
			const shipSpeeds = allocations.map((allocation) => (allocation.speed))
			const speed = Math.min(...shipSpeeds)
			if (!Number.isFinite(speed)) {
				throw new RangeError('Fleet speed must be finite.')
			}

			// Record total fuel -> fleet speed only when it beats cheaper options.
			if (speed > previousSpeed) {
				speeds[totalFuel] = speed
				previousSpeed = speed
			}

			const slowest = allocations.filter((allocation) => {
				return allocation.speed === speed
			})

			// One capped bottleneck prevents the entire fleet from going faster.
			const cannotAccelerate = slowest.some(({ship, fuel}) => {
				return ship.turboSpeed <= 0 || fuel >= ship.maxTurbo + 1
			})

			if (cannotAccelerate) {
				return speeds
			}

			// Give each tied slowest ship one more fuel for the next pass.
			// Skip intermediate fuel counts: boosting only some ties cannot help.
			for (const allocation of slowest) {
				allocation.fuel += 1
				allocation.speed = allocation.ship.calculateSpeed(allocation.fuel)
				totalFuel += 1
			}
		}
	}
}

export default Caravan
