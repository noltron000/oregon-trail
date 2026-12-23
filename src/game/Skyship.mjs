import items from './items.json' with {type: 'json'}

class Skyship {
	constructor(state = {}) {
		this.name = state.name
		this.crew = state.crew
		this.food = state.food
		this.fuel = state.fuel
		this.gold = state.gold
		this.cannons = state.cannons
		this.plating = state.plating
		this.maxWeight = state.maxWeight
		this.maxSpeed = state.maxSpeed
		this.reactor = state.reactor
		this.eatRate = state.eatRate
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

	setSail() {
		this.food = Math.max(0, this.food - (this.crew * this.eatRate) / items.food.weight)
		this.fuel -= this.reactor
		return this
	}

	serialize() {
		return {
			name: this.name,
			crew: this.crew,
			food: this.food,
			fuel: this.fuel,
			gold: this.gold,
			cannons: this.cannons,
			plating: this.plating,
			maxWeight: this.maxWeight,
			maxSpeed: this.maxSpeed,
			reactor: this.reactor,
			eatRate: this.eatRate,
			weight: this.weight,
			speed: this.speed,
		}
	}
}

export default Skyship
