import Caravan from './Caravan.mjs'
import Crewmate from './Crewmate.mjs'
import items from '../data/items.json' with {type: 'json'}

const sellPrice = (item) => Math.round(item.basePrice * item.sellRate)
const sortPreferredShips = (ships) => ships.slice().sort((a, b) => b.hp - a.hp)
const sortPreferredCrewmates = (crew) => crew.slice().sort((a, b) => {
	const score = (crewmate) => crewmate.attack * crewmate.hp * (crewmate.hp / crewmate.hpMax)
	return score(b) - score(a)
})

class Shop {
	constructor(caravan) {
		if (!(caravan instanceof Caravan)) throw new TypeError('Shop requires a caravan.')
		this.caravan = caravan
	}

	tradeSupplies(resource, buying, shipIndex, crewIndex) {
		if (!['food', 'fuel', 'cannons', 'crew'].includes(resource) || typeof buying !== 'boolean') {
			throw new RangeError('Invalid shop trade.')
		}
		const item = items[resource]
		const price = buying ? item.basePrice : sellPrice(item)
		if (buying && this.caravan.gold < price) throw new RangeError('Not enough gold.')

		if (resource === 'food' || resource === 'fuel') {
			if (!buying && this.caravan[resource] < item.sellAmount) throw new RangeError('Not enough supplies.')
			this.caravan[resource] += buying ? item.buyAmount : -item.sellAmount
		}
		else {
			const ship = this.#shopShip(shipIndex)
			if (resource === 'cannons') {
				if (buying && ship.cannons + item.buyAmount > ship.maxCannons) throw new RangeError('Not enough cannon capacity.')
				if (!buying && ship.cannons < item.sellAmount) throw new RangeError('Not enough cannons.')
				ship.cannons += buying ? item.buyAmount : -item.sellAmount
			}
			else if (buying) {
				if (ship.activeCrew.length >= ship.maxCrew) throw new RangeError('Not enough crew capacity.')
				ship.crew.push(new Crewmate())
			}
			else {
				const crewmate = this.#shopCrewmate(ship, crewIndex)
				if (this.caravan.activePartyMembers.length <= 1) throw new RangeError('Cannot sell the last active crewmate.')
				crewmate.released = true
			}
		}
		this.caravan.gold += buying ? -price : price
		return resource === 'crew'
			? (buying ? 'Hired a crewmate.' : 'Sold a crewmate.')
			: `${buying ? 'Bought' : 'Sold'} ${item.label.toLowerCase()}.`
	}

	repairHull(shipIndex) {
		const ship = this.#shopShip(shipIndex)
		const item = items.hullRepair
		if (ship.hp >= ship.hpMax) throw new RangeError('The ship does not need repairs.')
		if (this.caravan.gold < item.basePrice) throw new RangeError('Not enough gold.')
		ship.hp = Math.min(ship.hpMax, ship.hp + item.repairAmount)
		this.caravan.gold -= item.basePrice
		return 'Repaired the ship hull.'
	}

	shipSaleError(shipIndex) {
		const ship = this.caravan.fleet[shipIndex]
		if (!Number.isInteger(shipIndex) || !ship?.active) return 'Select an active ship.'
		const destinations = sortPreferredShips(this.caravan.activeShips.filter((other) => other !== ship))
		if (destinations.length === 0) return 'Cannot sell the last active ship.'
		if (!Number.isFinite(ship.basePrice) || ship.basePrice <= 0 ||
			!Number.isFinite(ship.sellRate) || ship.sellRate <= 0 || ship.sellRate > 1) {
			return 'This ship cannot be sold.'
		}
		const capacity = destinations.reduce((total, target) => total + Math.max(0, target.maxCrew - target.activeCrew.length), 0)
		const excessCrew = Math.max(0, ship.activeCrew.length - capacity)
		if (excessCrew > 0 && this.caravan.activePartyMembers.length <= excessCrew) {
			return 'Cannot sell the last active crewmate.'
		}
		return null
	}

	previewShipSale(shipIndex) {
		const error = this.shipSaleError(shipIndex)
		if (error) throw new RangeError(error)
		const ship = this.caravan.fleet[shipIndex]
		const destinations = sortPreferredShips(this.caravan.activeShips.filter((other) => other !== ship))
		const capacity = destinations.reduce((total, target) => total + Math.max(0, target.maxCrew - target.activeCrew.length), 0)
		const crew = sortPreferredCrewmates(ship.activeCrew)
		const retained = crew.slice(0, capacity)
		const soldCrew = crew.slice(capacity)

		const crewMoves = []
		const remainingCapacity = new Map(destinations.map((target) => [target, Math.max(0, target.maxCrew - target.activeCrew.length)]))
		const assign = (target) => {
			crewMoves.push({crewmate: retained.shift(), target})
			remainingCapacity.set(target, remainingCapacity.get(target) - 1)
		}
		for (const target of destinations) {
			if (retained.length && target.activeCrew.length === 0 && remainingCapacity.get(target) > 0) assign(target)
		}
		for (const target of destinations) {
			while (retained.length && remainingCapacity.get(target) > 0) assign(target)
		}

		let cannons = ship.cannons
		const cannonMoves = destinations.map((target) => {
			const amount = Math.min(cannons, Math.max(0, target.maxCannons - target.cannons))
			cannons -= amount
			return {target, amount}
		}).filter(({amount}) => amount > 0)
		return {
			ship,
			crewMoves,
			cannonMoves,
			soldCrew,
			soldCannons: cannons,
			price: sellPrice(ship) + soldCrew.length * sellPrice(items.crew) + cannons * sellPrice(items.cannons),
		}
	}

	sellShip(shipIndex) {
		const {ship, crewMoves, cannonMoves, soldCrew, price} = this.previewShipSale(shipIndex)
		for (const {crewmate, target} of crewMoves) {
			ship.crew.splice(ship.crew.indexOf(crewmate), 1)
			target.crew.push(crewmate)
		}
		for (const {target, amount} of cannonMoves) target.cannons += amount
		for (const crewmate of soldCrew) crewmate.released = true
		ship.cannons = 0
		ship.sold = true
		this.caravan.gold += price
		return `Sold the ship for ${price} gold.`
	}

	healCrewmate(shipIndex, crewIndex) {
		const crewmate = this.#shopCrewmate(this.#shopShip(shipIndex), crewIndex)
		const item = items.crewHealing
		if (crewmate.hp >= crewmate.hpMax) throw new RangeError('The crewmate does not need healing.')
		if (this.caravan.gold < item.basePrice) throw new RangeError('Not enough gold.')
		crewmate.hp = Math.min(crewmate.hpMax, crewmate.hp + item.repairAmount)
		this.caravan.gold -= item.basePrice
		return 'Healed a crewmate.'
	}

	canObtainDepartureSupplies() {
		const speeds = Object.keys(this.caravan.calculateFleetSpeedOptions()).map(Number)
		const requirements = {food: this.caravan.calculateFoodConsumption(), fuel: Math.min(...speeds)}
		let gold = this.caravan.gold + this.caravan.activeShips.reduce((total, ship) => {
			return total + Math.floor(ship.cannons / items.cannons.sellAmount) * sellPrice(items.cannons)
		}, 0)
		for (const resource of ['food', 'fuel']) {
			const item = items[resource]
			const amount = this.caravan[resource]
			const needed = requirements[resource]
			const surplus = Math.max(0, amount - needed)
			gold += Math.floor(surplus / item.sellAmount) * sellPrice(item)
			gold -= Math.ceil(Math.max(0, needed - amount) / item.buyAmount) * item.basePrice
		}
		return gold >= 0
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
}

export default Shop
