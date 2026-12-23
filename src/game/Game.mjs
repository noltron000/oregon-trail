import Caravan from './Caravan.mjs'

class Game {
	constructor(caravan) {
		this.caravan = caravan ?? new Caravan()
	}

	/*
	 * Group living opposing crewmates into engagements without changing either party.
	 * Each crewmate belongs to exactly one engagement.
	 * Both parties must be supplied as active crewmate lists.
	 */
	squareOffGroundCombat(party01, party02, engagements) {
		engagements ??= []
		const parties = [party01, party02]
		const combinedPartySize = party01.length + party02.length
		const numUniqueCrewmates = new Set([...party01, ...party02]).size
		if (combinedPartySize !== numUniqueCrewmates) {
			throw new Error('Each crewmate must appear in only one party.')
		}

		if (parties.some((party) => (party.length === 0))) {
			throw new Error('Both parties must have at least one living crewmate to fight.')
		}

		// With initial setup done, set up pools and engagements.
		const partyPool01 = [...party01]
		const partyPool02 = [...party02]
		const pools = [partyPool01, partyPool02]
		const assignedEngagements = new Map()

		// We want at least this many 1:1 engagements as a starting point.
		const minNumEngagements = Math.ceil(Math.min(partyPool01.length, partyPool02.length) * 3 / 4)

		// Rolls a random index, given a length of an array.
		const randomIndex = (length) => {
			const roll = Math.random()
			return Math.floor(roll * length)
		}

		// Form the minimum number of distinct one-on-one engagements.
		for (let index = 0; index < minNumEngagements; index++) {
			const crewmateIndex01 = randomIndex(pools[0].length)
			const crewmate01 = pools[0].splice(crewmateIndex01, 1)[0]
			const crewmateIndex02 = randomIndex(pools[1].length)
			const crewmate02 = pools[1].splice(crewmateIndex02, 1)[0]
			const engagement = [crewmate01, crewmate02]

			// Assign engagement to both crewmates.
			engagements.push(engagement)
			assignedEngagements.set(crewmate01, engagement)
			assignedEngagements.set(crewmate02, engagement)
		}

		// Assign leftover crewmates to random opponents,
		// joining an existing engagement or starting a new one.
		for (const pool of pools) {
			const opposingPool = pools.find((otherPool) => (otherPool !== pool)) ?? []
			const opposingParty = parties.find((party, index) => (pools[index] === opposingPool)) ?? []

			while (pool.length > 0) {
				const crewmate = pool.pop()
				const opposingCrewmateIndex = randomIndex(opposingParty.length)
				const opposingCrewmate = opposingParty[opposingCrewmateIndex]

				let engagement = assignedEngagements.get(opposingCrewmate)
				if (engagement) {
					// If the engagement exists, add the new crewmate to it.
					engagement.push(crewmate)
					assignedEngagements.set(crewmate, engagement)
				}
				else {
					// Otherwise, create a new engagement and assign both members.
					engagement = [crewmate, opposingCrewmate]
					engagements.push(engagement)
					assignedEngagements.set(crewmate, engagement)
					assignedEngagements.set(opposingCrewmate, engagement)

					// Do not forget to remove the opposing crewmate from the remaining pool!
					const opposingCrewmatePoolIndex = opposingPool.indexOf(opposingCrewmate)
					opposingPool.splice(opposingCrewmatePoolIndex, 1)
				}
			}
		}

		return engagements
	}

	/*
	 * Resolve one boarding round, applying all attacks simultaneously.
	 * Retain casualties in their crews with HP clamped to zero.
	 * Both crews must be supplied as active crewmate lists.
	 */
	resolveBoardingEngagement(crew01, crew02) {
		const crews = [crew01, crew02]
		const combinedCrewSize = crew01.length + crew02.length
		const numUniqueCrewmembers = new Set([...crew01, ...crew02]).size
		if (combinedCrewSize !== numUniqueCrewmembers) {
			throw new Error('Each crewmate must appear in only one crew.')
		}

		if (crews.some((crew) => (crew.length === 0))) {
			throw new Error('Both crews must have at least one living crewmate to fight.')
		}

		const damageRecord = new Map()
		for (const crew of crews) {
			const targets = crews.find((otherCrew) => (otherCrew !== crew))
			for (const crewmate of crew) {
				const target = targets[Math.floor(Math.random() * targets.length)]
				const damage = (damageRecord.get(target) ?? 0) + crewmate.attack
				damageRecord.set(target, damage)
			}
		}

		// Every living crewmate attacks before any damage is applied.
		for (const [crewmate, amount] of damageRecord) {
			crewmate.hp -= amount
		}
	}

	/*
	 * Resolve one cannon round between two fleets.
	 * Each ship directs all its cannons at one random enemy ship.
	 * Apply all damage together and set destroyed ships and their crew to 0 HP.
	 * Retain casualties in the fleets for reporting and later cleanup.
	 * Both fleets must be supplied as active ship lists.
	 */
	resolveShipCombat([fleet01, fleet02]) {
		const fleets = [fleet01, fleet02]
		const combinedFleetSize = fleet01.length + fleet02.length
		const numUniqueShips = new Set([...fleet01, ...fleet02]).size
		if (combinedFleetSize !== numUniqueShips) {
			throw new Error('Each ship must appear in only one fleet.')
		}

		if (fleets.some((fleet) => (fleet.length === 0))) {
			throw new Error('Both fleets must have at least one surviving ship to fight.')
		}

		// Choose each ship's target from enemies alive at the round's start.
		const damageRecord = new Map()
		for (let fleet of fleets) {
			const targets = fleets.find((otherFleet) => (otherFleet !== fleet))
			for (const ship of fleet) {
				if (ship.cannons <= 0) continue
				const target = targets[Math.floor(Math.random() * targets.length)]
				const damage = (damageRecord.get(target) ?? 0) + ship.cannons
				damageRecord.set(target, damage)
			}
		}

		// No ship loses HP until both fleets have fired their full volleys.
		for (const [ship, amount] of damageRecord) {
			ship.hp -= amount
		}

		// Adjust HP and retain destroyed ship/crewmate information.
		for (const fleet of fleets) {
			for (const ship of fleet) {
				if (ship.hp > 0) continue

				// Lose the ship and its active crew; released contractors are unaffected.
				ship.hp = 0
				for (const crewmate of ship.activeCrew) {
					crewmate.hp = 0
				}
			}
		}
	}
}

export default Game
