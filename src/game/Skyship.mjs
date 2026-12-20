import config from './gameConfig.json' with {type: 'json'}
import items from './items.json' with {type: 'json'}

class Skyship {
	constructor({
		weight,
		speed,
		...state
	} = {}) {
		Object.assign(this, state)
	}

	get weight() {
		return (
			this.crew * items.crew.weight +
			this.fuel * items.fuel.weight +
			this.food * items.food.weight +
			this.gold * items.gold.weight +
			this.cannons * items.cannons.weight +
			this.plating * items.plating.weight
		)
	}

	get speed() {
		return Math.round((this.maxSpeed * this.reactor) / 6)
	}

	get departureError() {
		if (!Number.isSafeInteger(this.reactor) || this.reactor < 1 || this.reactor > 6) {
			return 'Choose a whole number of fuel cores from 1 to 6.'
		}
		if (this.crew <= 0 || this.plating <= 0) {
			return 'The ship needs a crew and hull plating to depart.'
		}
		if (this.food < (this.crew * this.eatRate) / items.food.weight) {
			return 'Buy enough food to feed the crew before setting sail.'
		}
		if (this.fuel < this.reactor) {
			return 'Buy more fuel or lower the reactor output before setting sail.'
		}
		if (this.weight > this.maxWeight) {
			return 'Cargo is over capacity. Sell supplies at the dock before setting sail.'
		}
		return null
	}

	setSail() {
		if (this.departureError) {
			throw new RangeError(this.departureError)
		}
		this.food = Math.max(0, this.food - (this.crew * this.eatRate) / items.food.weight)
		this.fuel -= this.reactor
		return this
	}

	serialize() {
		return {
			...this,
			weight: this.weight,
			speed: this.speed,
		}
	}
}

export default Skyship
