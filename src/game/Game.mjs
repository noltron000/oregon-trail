import Caravan from './Caravan.mjs'

class Game {
	constructor(caravan) {
		this.caravan = caravan ?? new Caravan()
	}

	/*
	 * Resolve one cannon round between the player and enemy fleets.
	 * Each ship directs all its cannons at one random enemy ship.
	 * Apply all damage together and set destroyed ships and their crew to 0 HP.
	 * Retain casualties in the fleets for reporting and later cleanup.
	 */
	resolveShipCombat(playerFleet, enemyFleet, random = Math.random) {
		const fleets = [playerFleet, enemyFleet]
		if (fleets.some((fleet) => (!Array.isArray(fleet)))) {
			throw new TypeError('Ship combat requires two fleet arrays.')
		}

		const combinedFleetSize = playerFleet.length + enemyFleet.length
		const numUniqueShips = new Set([...playerFleet, ...enemyFleet]).size
		if (combinedFleetSize !== numUniqueShips) {
			throw new Error('Each ship must appear in only one fleet.')
		}

		// Filter out destroyed ships from both fleets.
		playerFleet = playerFleet.filter((ship) => (ship.hp > 0))
		enemyFleet = enemyFleet.filter((ship) => (ship.hp > 0))
		if (fleets.some((fleet) => (fleet.length === 0))) {
			throw new Error('Both fleets must have at least one surviving ship to fight.')
		}

		// Choose each ship's target from enemies alive at the round's start.
		const damageRecord = new Map()
		for (let fleet of fleets) {
			const targets = fleets.find((otherFleet) => (otherFleet !== fleet))
			for (const ship of fleet) {
				if (ship.hp <= 0 || ship.cannons <= 0) continue
				const target = targets[Math.floor(random() * targets.length)]
				const damage = (damageRecord.get(target) ?? 0) + ship.cannons
				damageRecord.set(target, damage)
			}
		}

		// No ship loses HP until both fleets have fired their full volleys.
		for (const [ship, amount] of damageRecord) {
			ship.hp = Math.max(0, ship.hp - amount)
		}

		// Adjust HP and retain destroyed ship/crewmate information.
		for (const fleet of fleets) {
			for (const ship of fleet) {
				if (ship.hp > 0) continue

				// Set ship and all crewmate HP to 0.
				ship.hp = 0
				for (const crewmate of ship.crew) crewmate.hp = 0
			}
		}
	}
}

export default Game
