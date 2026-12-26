class Crewmate {
	#hp
	#released

	constructor({
		name = '',

		hpMax = 10,
		hp = hpMax,

		attack = 6,
	} = {}) {
		this.name = name

		this.#hp = hp
		this.hpMax = hpMax

		this.attack = attack
		this.#released = false
	}

	serialize() {
		return {
			name: this.name,

			hp: this.hp,
			hpMax: this.hpMax,

			attack: this.attack,
			released: this.released,
		}
	}

	copy() {
		const copy = new Crewmate(this.serialize())
		if (this.released) copy.released = true
		return copy
	}

	/* Getters & Setters: Active, Lost, Released */
	get hp() {
		return this.#hp
	}

	set hp(newHp) {
		this.#hp = Math.min(Math.max(0, newHp), this.hpMax)
	}

	get dead() {
		return this.hp === 0
	}

	get active() {
		return !this.dead && !this.released
	}

	get released() {
		return this.#released
	}

	set released(wasReleased) {
		if (wasReleased && this.dead) {
			throw new Error('A dead crewmate cannot be released.')
		}
		else {
			this.#released = !!wasReleased
		}
	}

	rollDamage() {
		return Math.ceil((Math.random() * this.attack))
	}
}

export default Crewmate
