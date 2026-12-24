import Caravan from './Caravan.mjs'
import Crewmate from './Crewmate.mjs'
import CrewCombat from './CrewCombat.mjs'
import ShipCombat from './ShipCombat.mjs'
import Shop from './Shop.mjs'
import Skyship from './Skyship.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}

class Game {
	constructor(caravan) {
		this.caravan = caravan ?? new Caravan()
		this.fuelUse = config.defaultReactor
		this.status = null
		this.encounter = null
		this.message = 'Salvation begins its voyage.'
		this.log = [{day: this.caravan.days, text: this.message}]
	}

	findDepartureError() {
		if (this.status !== null) return 'The expedition has ended.'
		if (this.encounter) return 'Resolve the encounter before sailing.'
		if (this.caravan.activeShips.length === 0) return 'No active ships remain.'
		if (this.caravan.activePartyMembers.length === 0) return 'No active crewmates remain.'
		const speedOptions = this.caravan.calculateFleetSpeedOptions()
		if (!Object.hasOwn(speedOptions, this.fuelUse)) return 'Select a valid fuel allocation.'
		if (this.caravan.fuel < this.fuelUse) return 'Not enough fuel for this speed.'
		if (this.caravan.food < this.caravan.calculateFoodConsumption()) return 'Not enough food for another day.'
		return null
	}

	advanceDay(chance = Math.random(), shopChance = Math.random()) {
		const error = this.findDepartureError()
		if (error) throw new RangeError(error)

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
			const {crew, ...shipStats} = config.enemy
			const enemyShip = new Skyship({
				...shipStats,
				crew: Array.from({length: crew}, () => new Crewmate()),
			})
			this.encounter = {type: 'ATTACK', enemy: new Caravan({fleet: [enemyShip]})}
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

	leaveShop() {
		if (this.encounter?.type !== 'SHOP') throw new Error('The caravan is not at a shop.')
		this.encounter = null
		if (this.caravan.activePartyMembers.length === 0) {
			this.status = false
			this.recordMessage('No active crewmates remain.')
		}
		else {
			this.recordMessage('The caravan left the supply dock.')
			this.checkSupplies()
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
		this.message = message
		this.log.push({day: this.caravan.days, text: message})
		this.log = this.log.slice(-30)
	}
}

export default Game
