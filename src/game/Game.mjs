import Caravan from './Caravan.mjs'

class Game {
	constructor(caravan) {
		this.caravan = caravan ?? new Caravan()
	}

	/*
	 * Group living opposing crewmates into engagements without changing either crew.
	 * Each crewmate belongs to exactly one engagement.
	 */
	squareOffGroundCombat(playerParty, enemyParty, engagements) {
		engagements ??= []
		const parties = [playerParty, enemyParty]
		if (parties.some((party) => (!Array.isArray(party)))) {
			throw new TypeError('Boarding combat requires two party arrays.')
		}

		const combinedPartySize = playerParty.length + enemyParty.length
		const numUniqueCrewmates = new Set([...playerParty, ...enemyParty]).size
		if (combinedPartySize !== numUniqueCrewmates) {
			throw new Error('Each crewmate must appear in only one party.')
		}

		// Filter out dead crewmates from both parties.
		parties[0] = playerParty.filter((crewmate) => (crewmate.hp > 0))
		parties[1] = enemyParty.filter((crewmate) => (crewmate.hp > 0))
		playerParty = parties[0]
		enemyParty = parties[1]

		if (parties.some((crew) => (crew.length === 0))) {
			throw new Error('Both parties must have at least one living crewmate to fight.')
		}

		// With initial setup done, set up pools and engagements.
		const playerPool = [...playerParty]
		const enemyPool = [...enemyParty]
		const pools = [playerPool, enemyPool]
		const assignedEngagements = new Map()

		// We want at least this many 1:1 engagements as a starting point.
		const minNumEngagements = Math.ceil(Math.min(playerPool.length, enemyPool.length) * 3 / 4)

		// Rolls a random index, given a length of an array.
		const randomIndex = (length) => {
			const roll = Math.random()
			return Math.floor(roll * length)
		}

		// Form the minimum number of distinct one-on-one engagements.
		for (let index = 0; index < minNumEngagements; index++) {
			const playerCrewmateIndex = randomIndex(pools[0].length)
			const playerCrewmate = pools[0].splice(playerCrewmateIndex, 1)[0]
			const enemyCrewmateIndex = randomIndex(pools[1].length)
			const enemyCrewmate = pools[1].splice(enemyCrewmateIndex, 1)[0]
			const engagement = [playerCrewmate, enemyCrewmate]

			// Assign engagement to both crewmates.
			engagements.push(engagement)
			assignedEngagements.set(playerCrewmate, engagement)
			assignedEngagements.set(enemyCrewmate, engagement)
		}

		// Assign leftover crewmates to random opponents,
		// joining an existing engagement or starting a new one.
		for (const pool of pools) {
			const rivalPool = pools.find((otherPool) => (otherPool !== pool)) ?? []
			const rivalParty = parties.find((party, index) => (pools[index] === rivalPool)) ?? []

			while (pool.length > 0) {
				const crewmate = pool.pop()
				const rivalCrewmateIndex = randomIndex(rivalParty.length)
				const rivalCrewmate = rivalParty[rivalCrewmateIndex]

				let engagement = assignedEngagements.get(rivalCrewmate)
				if (engagement) {
					// If the engagement exists, add the new crewmate to it.
					engagement.push(crewmate)
					assignedEngagements.set(crewmate, engagement)
				}
				else {
					// Otherwise, create a new engagement and assign both members.
					engagement = [crewmate, rivalCrewmate]
					engagements.push(engagement)
					assignedEngagements.set(crewmate, engagement)
					assignedEngagements.set(rivalCrewmate, engagement)

					// Do not forget to remove the rival crewmate from the remaining pool!
					const rivalCrewmateIndex = rivalPool.indexOf(rivalCrewmate)
					rivalPool.splice(rivalCrewmateIndex, 1)
				}
			}
		}

		return engagements
	}

	/*
	 * Resolve one boarding round, applying all attacks simultaneously.
	 * Retain casualties in their crews with HP clamped to zero.
	 */
	resolveBoardingEngagement(playerCrewmates, enemyCrewmates) {
		const crews = [playerCrewmates, enemyCrewmates]
		if (crews.some((crew) => (!Array.isArray(crew)))) {
			throw new TypeError('Boarding combat requires two crew arrays.')
		}
		const combinedCrewSize = playerCrewmates.length + enemyCrewmates.length
		if (new Set([...playerCrewmates, ...enemyCrewmates]).size !== combinedCrewSize) {
			throw new Error('Each crewmate must appear in only one crew.')
		}

		crews[0] = playerCrewmates.filter((crewmate) => (crewmate.hp > 0))
		crews[1] = enemyCrewmates.filter((crewmate) => (crewmate.hp > 0))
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
			crewmate.hp = Math.max(0, crewmate.hp - amount)
		}
	}

	/*
	 * Resolve one cannon round between the player and enemy fleets.
	 * Each ship directs all its cannons at one random enemy ship.
	 * Apply all damage together and set destroyed ships and their crew to 0 HP.
	 * Retain casualties in the fleets for reporting and later cleanup.
	 */
	resolveShipCombat(playerFleet, enemyFleet) {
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
				const target = targets[Math.floor(Math.random() * targets.length)]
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
