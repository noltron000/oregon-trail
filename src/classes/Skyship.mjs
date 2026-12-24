class Skyship {
	#hp
	#sold

	constructor({
		name = '',
		baseSpeed = 0,
		turboSpeed = 0,
		maxTurbo = 1,
		hpMax = 0,
		hp = hpMax,
		cannons = 2,
		maxCannons = 6,
		crew = [],
		maxCrew = 12,
	} = {}) {
		this.name = name
		this.baseSpeed = baseSpeed
		this.turboSpeed = turboSpeed
		this.maxTurbo = maxTurbo
		this.hpMax = hpMax
		this.cannons = cannons
		this.maxCannons = maxCannons
		this.crew = crew
		this.maxCrew = maxCrew

		// Private properties, used for gated validators.
		this.#hp = hp
		this.#sold = false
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
