class Skyship {
	constructor({
		name = '',
		speed = 0,
		hpMax = 0,
		hp = hpMax,
		cannons = 0,
		crew = [],
	} = {}) {
		this.name = name
		this.speed = speed
		this.hpMax = hpMax
		this.hp = hp
		this.cannons = cannons
		this.crew = crew
	}
}

export default Skyship
