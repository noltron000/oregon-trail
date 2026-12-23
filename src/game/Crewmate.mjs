class Crewmate {
	constructor({
		name = '',
		hpMax = 0,
		hp = hpMax,
		attack = 0,
	} = {}) {
		this.name = name
		this.hpMax = hpMax
		this.hp = hp
		this.attack = attack
	}
}

export default Crewmate
