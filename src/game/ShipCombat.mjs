class ShipCombat {
	/**
	 * @param {[any[], any[]]} [rivalFleets=[[], []]]
	 */
	constructor(rivalFleets = [[], []]) {
		if (!Array.isArray(rivalFleets) || rivalFleets.length !== 2 || rivalFleets.some((fleet) => (!Array.isArray(fleet)))) {
			throw new TypeError('Ship combat requires two fleet lists.')
		}

		const [fleet01, fleet02] = rivalFleets
		// Ensure that fleets only have unique ships.
		const combinedFleetSize = fleet01.length + fleet02.length
		const numUniqueShips = new Set([...fleet01, ...fleet02]).size
		if (combinedFleetSize !== numUniqueShips) {
			throw new Error('Each ship must appear only once in either fleet.')
		}

		this.fleets = rivalFleets
	}

	getOtherFleet(fleet) {
		const fleetIndex = this.fleets.indexOf(fleet)
		if (fleetIndex === -1) {
			throw new Error('Fleet must belong to this ship combat.')
		}
		return this.fleets[1 - fleetIndex]
	}

	resolveRound() {
		// If one or both fleets have no ships, we can return early.
		if (this.fleets.some((fleet) => (fleet.length === 0))) return

		// Calculate how much damage each ship takes.
		const damageRecord = new Map()
		for (const fleet of this.fleets) {
			const targets = this.getOtherFleet(fleet)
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
		for (const fleet of this.fleets) {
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
