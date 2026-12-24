const FOOD_RATE = 3

class Caravan {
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

	/* Party Getter: Obtains all crew members on all ships in this Caravan. */
	get party() {
		return this.fleet.flatMap((ship) => (ship.crew))
	}

	get lostPartyMembers() {
		return this.party.filter((crewmate) => (crewmate.dead))
	}

	get releasedPartyMembers() {
		return this.party.filter((crewmate) => (crewmate.released))
	}

	get activePartyMembers() {
		return this.party.filter((crewmate) => (crewmate.active))
	}

	/* Ship Getters */
	get lostShips() {
		return this.fleet.filter((ship) => (ship.destroyed))
	}

	get soldShips() {
		return this.fleet.filter((ship) => (ship.sold))
	}

	get activeShips() {
		return this.fleet.filter((ship) => (ship.active))
	}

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
				return ship.turboSpeed <= 0 || fuel + 1 > ship.maxTurbo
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
