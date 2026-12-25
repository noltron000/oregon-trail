import Caravan from './Caravan.mjs'
import Crewmate from './Crewmate.mjs'
import items from '../data/items.json' with {type: 'json'}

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
		const price = buying ? item.basePrice : Math.round(item.basePrice * item.sellRate)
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
				this.#shopCrewmate(ship, crewIndex).released = true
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

	sellShip(shipIndex) {
		const ship = this.#shopShip(shipIndex)
		if (ship.activeCrew.length > 0) throw new RangeError("Move or release the ship's crew first.")
		if (!Number.isFinite(ship.basePrice) || ship.basePrice <= 0 ||
			!Number.isFinite(ship.sellRate) || ship.sellRate <= 0 || ship.sellRate > 1) {
			throw new RangeError('This ship cannot be sold.')
		}
		const price = Math.round(ship.basePrice * ship.sellRate)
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
