import Caravan from './Caravan.mjs'

const randomIndex = (length) => (Math.floor(Math.random() * length))

class CrewCombat {
	/**
	 * @param {[Caravan, Caravan]} [rivalCaravans]
	 */
	constructor(rivalCaravans = [new Caravan(), new Caravan()]) {
		if (!Array.isArray(rivalCaravans) || rivalCaravans.length !== 2 || rivalCaravans.some((caravan) => (!(caravan instanceof Caravan)))) {
			throw new TypeError('Crew combat requires two caravans.')
		}

		const rivalParties = rivalCaravans.map((caravan) => (caravan.party))
		const [party01, party02] = rivalParties
		// Ensure that parties only have unique crewmates.
		const combinedCrewmateCount = party01.length + party02.length
		const numUniqueCrewmates = new Set([...party01, ...party02]).size
		if (combinedCrewmateCount !== numUniqueCrewmates) {
			throw new Error('Each crewmate must appear only once in either party.')
		}

		this.caravans = rivalCaravans
		this.meleeNodes = []
	}

	get assignedMelees() {
		const assignedMelees = new Map()
		// Map each crewmate to their active melee so idle opponents can join it.
		for (const melee of this.meleeNodes) {
			for (const crewmate of melee.flat()) {
				assignedMelees.set(crewmate, melee)
			}
		}
		return assignedMelees
	}

	get idleCrewmatePools() {
		// Get all crewmates that are assigned to melee nodes.
		const assignedCrewmates = new Set(this.meleeNodes.flat(2))
		// Return all crewmates that are not assigned to any melee nodes.
		return this.caravans.map((caravan) => (
			caravan.activePartyMembers.filter((crewmate) => (!assignedCrewmates.has(crewmate)))
		))
	}

	resolveCombat() {
		while (this.caravans.every((caravan) => (caravan.activePartyMembers.length > 0))) {
			this.resolveRound()
		}

		const winner = this.caravans.find((caravan) => (caravan.activePartyMembers.length > 0))
		return winner ?? null
	}

	resolveRound() {
		this.prepareRound()
		for (const meleeNode of this.meleeNodes) {
			this.resolveMeleeNodeStep(meleeNode)
		}
		this.roundCleanup()
	}

	prepareRound() {
		// First thing's first: get idle crewmates.
		let idleCrewmatePools = this.idleCrewmatePools

		// Extract some information about idle crewmate pools...
		const bothTeamsHaveNoIdleCrewmates = idleCrewmatePools
			.every((pool) => (pool.length === 0))
		const oneTeamHasNoIdleCrewmates  = idleCrewmatePools
			.some((pool) => (pool.length === 0))

		// If there are no idle crewmates, then we don't need to adjust any melee nodes.
		if (bothTeamsHaveNoIdleCrewmates) {
			return this.meleeNodes
		}
		// If one team has no idle crewmates and there are no active melees, we can exit early.
		else if (oneTeamHasNoIdleCrewmates && this.meleeNodes.length === 0) {
			return this.meleeNodes
		}

		// Seperate idle crewmate groups.
		const [idleGroup01, idleGroup02] = idleCrewmatePools

		// Determine the minimum number of new melees to create.
		const minNumMelees = Math.floor(Math.min(idleGroup01.length, idleGroup02.length) * 3 / 4)

		/* SET UP MINIMUM NUMBER OF NEW MELEE NODES */

		let meleeIndex = 0
		while (meleeIndex++ < minNumMelees) {
			// Randomly pair up two rival crewmates to fight.
			const index01 = randomIndex(idleGroup01.length)
			const crewmate01 = idleGroup01.splice(index01, 1)[0]

			const index02 = randomIndex(idleGroup02.length)
			const crewmate02 = idleGroup02.splice(index02, 1)[0]

			// Create a new melee node with the selected crewmates.
			const melee = [[crewmate01], [crewmate02]]
			this.meleeNodes.push(melee)
		}

		/* ARRANGE REMAINING IDLE MEMBERS TO NEW OR EXISTING MELEE NODES */

		for (const teamIndex of this.idleCrewmatePools.keys()) {
			// Find information about the opposing team.
			const opposingTeamIndex = 1 - teamIndex
			const opposingParty = this.caravans[opposingTeamIndex].activePartyMembers

			// Pair up remaining idle members with random rivals.
			while (this.idleCrewmatePools[teamIndex].length > 0) {
				// Get the crewmate who wants to fight.
				const crewmate = this.idleCrewmatePools[teamIndex].pop()
				// Get the rival crewmate to fight.
				const opposingCrewmateIndex = randomIndex(opposingParty.length)
				const opposingCrewmate = opposingParty[opposingCrewmateIndex]

				let meleeNode = this.assignedMelees.get(opposingCrewmate)
				if (meleeNode) {
					// Add the crewmate to an existing melee node.
					meleeNode[teamIndex].push(crewmate)
				}
				else {
					// Add both crewmates to the new melee node.
					meleeNode = [[], []]
					meleeNode[teamIndex].push(crewmate)
					meleeNode[opposingTeamIndex].push(opposingCrewmate)
					this.meleeNodes.push(meleeNode)
				}
			}
		}

		return this.meleeNodes
	}

	resolveMeleeNodeStep([group01, group02]) {
		const groups = [group01, group02]

		// A melee without two opposing groups has no attacks to resolve.
		if (groups.some((group) => (group.length === 0))) return

		// Accumulate all attacks before applying damage so attacks are simultaneous.
		const damageRecord = new Map()
		for (const group of groups) {
			const targets = groups.find((otherGroup) => (otherGroup !== group))
			for (const crewmate of group) {
				const target = targets[Math.floor(Math.random() * targets.length)]
				const damage = (damageRecord.get(target) ?? 0) + crewmate.rollDamage()
				damageRecord.set(target, damage)
			}
		}

		// Update crewmate hp based on this round of melee combat.
		for (const [crewmate, amount] of damageRecord) {
			crewmate.hp = Math.max(0, crewmate.hp - amount)
		}

		// Remove defeated crewmates in place, iterating backward to avoid skipped entries.
		for (const group of groups) {
			for (let index = group.length - 1; index >= 0; index--) {
				if (group[index].hp === 0) group.splice(index, 1)
			}
		}
	}

	roundCleanup() {
		for (let index = this.meleeNodes.length - 1; index >= 0; index--) {
			const melee = this.meleeNodes[index]
			// Drop melees with an empty side; active survivors become idle once unassigned.
			if (melee.every((group) => (group.length > 0))) continue
			this.meleeNodes.splice(index, 1)
		}
	}
}

export default CrewCombat
