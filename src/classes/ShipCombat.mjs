import Caravan from './Caravan.mjs'

class ShipCombat {
	/**
	 * @param {[Caravan, Caravan]} [rivalCaravans]
	 */
	constructor(rivalCaravans = [new Caravan(), new Caravan()]) {
		if (!Array.isArray(rivalCaravans) || rivalCaravans.length !== 2 || rivalCaravans.some((caravan) => (!(caravan instanceof Caravan)))) {
			throw new TypeError('Ship combat requires two caravans.')
		}

		const rivalFleets = rivalCaravans.map((caravan) => (caravan.fleet))
		const [fleet01, fleet02] = rivalFleets
		// Ensure that fleets only have unique ships.
		const combinedFleetSize = fleet01.length + fleet02.length
		const numUniqueShips = new Set([...fleet01, ...fleet02]).size
		if (combinedFleetSize !== numUniqueShips) {
			throw new Error('Each ship must appear only once in either fleet.')
		}

		this.caravans = rivalCaravans
	}

	resolveRound() {
		const fleets = this.caravans.map((caravan) => (caravan.activeShips))
		// If one or both fleets have no ships, we can return early.
		if (fleets.some((fleet) => (fleet.length === 0))) return

		// Calculate how much damage each ship takes.
		const damageRecord = new Map()
		for (const [index, fleet] of fleets.entries()) {
			const targets = fleets[1 - index]
			for (const ship of fleet) {
				if (ship.cannons <= 0) continue
				const target = targets[Math.floor(Math.random() * targets.length)]
				const damage = (damageRecord.get(target) ?? 0) + ship.cannons
				damageRecord.set(target, damage)
			}
		}

		// Deal damage to each ship as previously calculated.
		for (const [ship, amount] of damageRecord) {
			ship.hp -= amount
		}

		// Deal relevant damage to each crewmate as well.
		for (const fleet of fleets) {
			for (const ship of fleet) {
				// If the ship still has hp, then its crew is safe.
				if (ship.hp > 0) continue
				// Otherwise, kill its entire crew.
				for (const crewmember of ship.activeCrew) {
					crewmember.hp = 0
				}
			}
		}
	}
}

export default ShipCombat
