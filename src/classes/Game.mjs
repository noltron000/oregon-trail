import Caravan from './Caravan.mjs'
import Crewmate from './Crewmate.mjs'
import CrewCombat from './CrewCombat.mjs'
import ShipCombat from './ShipCombat.mjs'
import Skyship from './Skyship.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}
import items from '../data/items.json' with {type: 'json'}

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

	tradeSupplies(resource, buying, shipIndex, crewIndex) {
		if (this.encounter?.type !== 'SHOP') throw new Error('The caravan is not at a shop.')
		if (!['food', 'fuel', 'cannons', 'crew'].includes(resource) || typeof buying !== 'boolean') {
			throw new RangeError('Invalid shop trade.')
		}
		const item = items[resource]
		const price = buying ? item.basePrice : Math.round(item.basePrice * item.sellRate)
		if (buying && this.caravan.gold < price) throw new RangeError('Not enough gold.')

		if (resource === 'food' || resource === 'fuel') {
			if (!buying && this.caravan[resource] < item.sellAmount) throw new RangeError('Not enough supplies.')
			this.caravan[resource] += buying ? item.buyAmount : -item.sellAmount
		}
		else {
			const ship = this.#shopShip(shipIndex)
			if (resource === 'cannons') {
				if (!buying && ship.cannons < item.sellAmount) throw new RangeError('Not enough cannons.')
				ship.cannons += buying ? item.buyAmount : -item.sellAmount
			}
			else if (buying) {
				ship.crew.push(new Crewmate())
			}
			else {
				this.#shopCrewmate(ship, crewIndex).released = true
			}
		}
		this.caravan.gold += buying ? -price : price
		const message = resource === 'crew'
			? (buying ? 'Hired a crewmate.' : 'Released a crewmate.')
			: `${buying ? 'Bought' : 'Sold'} ${item.label.toLowerCase()}.`
		this.recordMessage(message)
	}

	repairHull(shipIndex) {
		if (this.encounter?.type !== 'SHOP') throw new Error('The caravan is not at a shop.')
		const ship = this.#shopShip(shipIndex)
		const item = items.hullRepair
		if (ship.hp >= ship.hpMax) throw new RangeError('The ship does not need repairs.')
		if (this.caravan.gold < item.basePrice) throw new RangeError('Not enough gold.')
		ship.hp = Math.min(ship.hpMax, ship.hp + item.repairAmount)
		this.caravan.gold -= item.basePrice
		this.recordMessage('Repaired the ship hull.')
	}

	healCrewmate(shipIndex, crewIndex) {
		if (this.encounter?.type !== 'SHOP') throw new Error('The caravan is not at a shop.')
		const crewmate = this.#shopCrewmate(this.#shopShip(shipIndex), crewIndex)
		const item = items.crewHealing
		if (crewmate.hp >= crewmate.hpMax) throw new RangeError('The crewmate does not need healing.')
		if (this.caravan.gold < item.basePrice) throw new RangeError('Not enough gold.')
		crewmate.hp = Math.min(crewmate.hpMax, crewmate.hp + item.repairAmount)
		this.caravan.gold -= item.basePrice
		this.recordMessage('Healed a crewmate.')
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

	#shopShip(index) {
		const ship = this.caravan.fleet[index]
		if (!Number.isInteger(index) || !ship?.active) throw new RangeError('Select an active ship.')
		return ship
	}

	#shopCrewmate(ship, index) {
		const crewmate = ship.crew[index]
		if (!Number.isInteger(index) || !crewmate?.active) throw new RangeError('Select an active crewmate.')
		return crewmate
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
