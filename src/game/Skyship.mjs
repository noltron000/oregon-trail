import config from './configuration.mjs'

class Skyship {
	constructor({weight, speed, ...state} = {}) {
		Object.assign(this, state)
	}

	get weight() {
		return (
			this.crew * config.crew +
			this.fuel * config.fuel +
			this.food * config.food +
			this.gold * config.gold +
			this.cannons * config.cannons +
			this.plating * config.plating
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
		if (this.food < (this.crew * this.eatRate) / config.food) {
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
		this.food = Math.max(0, this.food - (this.crew * this.eatRate) / config.food)
		this.fuel -= this.reactor
		this.duration += 1
		this.odometer = Math.min(config.finalMile, this.odometer + this.speed)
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
