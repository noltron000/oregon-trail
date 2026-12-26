import Caravan from './Caravan.mjs'
import CrewCombat from './CombatLogic/CrewCombat.mjs'
import ShipCombat from './CombatLogic/ShipCombat.mjs'
import Shop from './Shop.mjs'
import VoyageLog from './VoyageLog.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}

class Game {
	constructor(caravan) {
		this.caravan = caravan ?? new Caravan()
		this.fuelUse = config.defaultReactor
		this.status = null
		this.encounter = null
		this.voyageLog = new VoyageLog()
		this.recordMessage('The caravan begins its voyage.')
	}

	serialize() {
		return {
			caravan: this.caravan.serialize(),
			fuelUse: this.fuelUse,
			status: this.status,
			encounter: this.encounter ? {
				...this.encounter,
				...(this.encounter.enemy ? {enemy: this.encounter.enemy.serialize()} : {}),
			} : null,
			voyageLog: this.voyageLog.entries.map((entry) => ({...entry})),
		}
	}

	copy() {
		const serialized = this.serialize()
		const copy = new Game(this.caravan.copy())
		copy.fuelUse = serialized.fuelUse
		copy.status = serialized.status
		copy.voyageLog = new VoyageLog(serialized.voyageLog)
		copy.encounter = serialized.encounter ? {...serialized.encounter} : null
		if (copy.encounter?.enemy) copy.encounter.enemy = this.encounter.enemy.copy()
		return copy
	}

	get message() {
		return this.voyageLog.message
	}

	get log() {
		return this.voyageLog.entries
	}

	findDepartureError({leavingShop = false} = {}) {
		if (this.status !== null) return 'The expedition has ended.'
		if (this.encounter && !(leavingShop && this.encounter.type === 'SHOP')) return 'Resolve the encounter before sailing.'
		if (this.caravan.activeShips.length === 0) return 'No active ships remain.'
		if (this.caravan.activePartyMembers.length === 0) return 'No active crewmates remain.'
		if (this.caravan.activeShips.some((ship) => (ship.activeCrew.length === 0))) return 'Crew or abandon ships without active crew before sailing.'
		const speedOptions = this.caravan.calculateFleetSpeedOptions()
		if (!Object.hasOwn(speedOptions, this.fuelUse)) return 'Select a valid fuel allocation.'
		if (this.caravan.fuel < this.fuelUse) return 'Not enough fuel for this speed.'
		if (this.caravan.food < this.caravan.calculateFoodConsumption()) return 'Not enough food for another day.'
		return null
	}

	advanceDay(chance = Math.random(), shopChance = Math.random()) {
		const error = this.findDepartureError({leavingShop: true})
		if (error) throw new RangeError(error)

		if (this.encounter?.type === 'SHOP') {
			this.encounter = null
			this.recordMessage('The caravan left the supply dock.')
		}
		const speed = this.caravan.calculateFleetSpeedOptions()[this.fuelUse]
		this.caravan.food -= this.caravan.calculateFoodConsumption()
		this.caravan.fuel -= this.fuelUse
		this.caravan.days += 1
		this.caravan.distance += speed

		if (this.caravan.distance >= config.finalMile) {
			this.status = true
			this.recordMessage('The caravan reached its destination!')
		}
		else if (chance < config.eventRate) {
			this.encounter = {type: 'ATTACK', enemy: Caravan.generateNewCaravan(config.enemy.fleetBudget)}
			this.recordMessage('Sky bandits are attacking the caravan.')
		}
		else if (shopChance < config.shopRate) {
			this.encounter = {type: 'SHOP'}
			this.recordMessage('The caravan found a supply dock.')
		}
		else {
			this.recordMessage(`The caravan traveled ${speed} miles.`)
			this.checkSupplies()
		}
	}

	resolveEncounter() {
		if (this.encounter?.type !== 'ATTACK') throw new Error('There is no attack to resolve.')

		const enemy = this.encounter.enemy
		new ShipCombat([this.caravan, enemy]).resolveRound()
		const winner = new CrewCombat([this.caravan, enemy]).resolveCombat()
		this.encounter = null

		if (winner !== this.caravan || this.caravan.activeShips.length === 0) {
			this.status = false
			this.recordMessage('The caravan was defeated.')
		}
		else {
			this.recordMessage('The caravan defeated the sky bandits.')
			this.checkSupplies()
		}
	}

	get shop() {
		if (this.encounter?.type !== 'SHOP') throw new Error('The caravan is not at a shop.')
		return new Shop(this.caravan)
	}

	checkDockSupplies() {
		if (this.encounter?.type === 'SHOP' && this.caravan.activeShips.length === 1 &&
			this.caravan.activePartyMembers.length === 1 && !this.shop.canObtainDepartureSupplies()) {
			this.status = false
			this.encounter = null
			this.recordMessage('The caravan ran out of supplies.')
		}
	}

	checkSupplies() {
		const options = Object.keys(this.caravan.calculateFleetSpeedOptions()).map(Number)
		if (this.caravan.food < this.caravan.calculateFoodConsumption() ||
			options.every((fuel) => (fuel > this.caravan.fuel))) {
			this.status = false
			this.recordMessage('The caravan ran out of supplies.')
		}
	}

	recordMessage(message) {
		this.voyageLog.record(this.caravan.days, message)
	}
}

export default Game
