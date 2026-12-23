class Caravan {
	constructor({
		fleet = [],
		gold = 0,
		food = 0,
		fuel = 0,
		days = 0,
		distance = 0,
	} = {}) {
		this.fleet = fleet
		this.gold = gold
		this.food = food
		this.fuel = fuel
		this.days = days
		this.distance = distance
	}

	get party() {
		return this.fleet.flatMap((ship) => (ship.crew))
	}
}

export default Caravan
