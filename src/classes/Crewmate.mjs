class Crewmate {
	#hp
	#abandoned
	#sold

	/**
	 * @param {object} [options]
	 * ---
	 * @param {string} [options.name]
	 * @param {boolean} [options.abandoned]
	 * @param {boolean} [options.sold]
	 *
	 * @param {number} [options.maxHp]
	 * @param {number} [options.hp]
	 *
	 * @param {number} [options.attack]
	 */
	constructor({
		name = '',
		abandoned = false,
		sold = false,

		maxHp = 10,
		hp = maxHp,

		attack = 6,
	} = {}) {
		this.name = name
		this.abandoned = abandoned
		this.sold = sold

		this.maxHp = maxHp
		this.hp = hp

		this.attack = attack
	}

	serialize() {
		return {
			name: this.name,
			abandoned: this.abandoned,
			sold: this.sold,

			maxHp: this.maxHp,
			hp: this.hp,

			attack: this.attack,
		}
	}

	copy() {
		return new Crewmate(this.serialize())
	}

	/* Getters & Setters: HP, Active, Dead, Sold, and Abandoned */

	get dead() {return this.hp === 0}
	get active() {return !(this.dead || this.abandoned || this.sold)}

	get hp() {return this.#hp}
	set hp(newHp) {
		this.#hp = Math.min(Math.max(0, newHp), this.maxHp)
	}

	get abandoned() {return this.#abandoned}
	set abandoned(wasAbandoned) {
		if (wasAbandoned && (this.dead || this.sold)) {
			throw new Error('A dead or sold crewmate cannot be abandoned.')
		}
		else {
			this.#abandoned = !!wasAbandoned
		}
	}

	get sold() {return this.#sold}
	set sold(wasSold) {
		if (wasSold && (this.dead || this.abandoned)) {
			throw new Error('A dead or abandoned crewmate cannot be sold.')
		}
		else {
			this.#sold = !!wasSold
		}
	}

	rollDamage() {
		return Math.ceil((Math.random() * this.attack))
	}

	calculateValue() {
		return this.attack * this.hp * this.hp / this.maxHp / 100
	}
}

export default Crewmate
