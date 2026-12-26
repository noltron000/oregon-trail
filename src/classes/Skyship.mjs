class Skyship {
	#hp
	#sold

	/**
	 * @param {object} [options]
	 * ---
	 * @param {string} [options.name]
	 * @param {number} [options.basePrice]
	 * @param {number} [options.sellRate]
	 * @param {number} [options.baseSpeed]
	 * @param {number} [options.turboSpeed]
	 * @param {number} [options.maxTurbo]
	 * @param {number} [options.hpMax]
	 * @param {number} [options.hp]
	 * @param {number} [options.cannons]
	 * @param {number} [options.maxCannons]
	 * @param {any[]} [options.crew]
	 * @param {number} [options.maxCrew]
	 */
	constructor({
		name = '',

		crew = [],
		maxCrew = 12,

		hpMax = 0,
		hp = hpMax,

		basePrice = 0,
		sellRate = 0,

		baseSpeed = 0,
		turboSpeed = 0,
		maxTurbo = 1,

		cannons = 2,
		maxCannons = 6,
	} = {}) {
		this.name = name
		this.#sold = false

		this.crew = crew
		this.maxCrew = maxCrew

		this.#hp = hp
		this.hpMax = hpMax

		this.basePrice = basePrice
		this.sellRate = sellRate

		this.baseSpeed = baseSpeed
		this.turboSpeed = turboSpeed
		this.maxTurbo = maxTurbo

		this.cannons = cannons
		this.maxCannons = maxCannons
	}

	serialize() {
		return {
			name: this.name,
			sold: this.sold,

			crew: this.crew.map((crewmate) => crewmate.serialize()),
			maxCrew: this.maxCrew,

			hp: this.hp,
			hpMax: this.hpMax,

			basePrice: this.basePrice,
			sellRate: this.sellRate,

			baseSpeed: this.baseSpeed,
			turboSpeed: this.turboSpeed,
			maxTurbo: this.maxTurbo,

			cannons: this.cannons,
			maxCannons: this.maxCannons,
		}
	}

	copy() {
		const copy = new Skyship({
			...this.serialize(),
			crew: this.crew.map((crewmate) => crewmate.copy()),
		})
		if (this.sold) copy.sold = true
		return copy
	}


	/* Getters & Setters: Active, Destroyed, and Sold */
	get hp() {
		return this.#hp
	}

	set hp(newHp) {
		this.#hp = Math.max(0, newHp)
	}

	get destroyed() {
		return this.hp === 0
	}

	get active() {
		return !this.sold && !this.destroyed
	}

	get sold() {
		return this.#sold
	}

	set sold(wasSold) {
		if (wasSold && this.destroyed) {
			throw new Error('A destroyed ship cannot be sold.')
		}
		else {
			this.#sold = !!wasSold
		}
	}

	/* Crew Getters */
	get activeCrew() {
		return this.crew.filter((crewmate) => (crewmate.active))
	}

	get lostCrew() {
		return this.crew.filter((crewmate) => (crewmate.dead))
	}

	get releasedCrew() {
		return this.crew.filter((crewmate) => (crewmate.released))
	}

	/* Logic */
	calculateSpeed(fuel) {
		if (fuel <= 0 || fuel > this.maxTurbo) {
			throw new RangeError(`Fuel provided must be positive and nonzero, and be no greater than maxTurbo (${this.maxTurbo}).`)
		}
		return this.baseSpeed + this.turboSpeed * (fuel - 1)
	}

	calculateFuel(speed) {
		let fuel = 1
		if (speed !== this.baseSpeed) {
			fuel = (speed - this.baseSpeed) / this.turboSpeed + 1
			fuel = Math.max(1, Math.ceil(fuel))
		}
		if (!Number.isFinite(fuel) || fuel > this.maxTurbo) {
			throw new RangeError(`Required fuel must be finite and no greater than maxTurbo (${this.maxTurbo}).`)
		}
		return fuel
	}
}

export default Skyship
