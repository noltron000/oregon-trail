import Crewmate from './Crewmate.mjs'

class Skyship {
	#hp
	#sold
	#abandoned

	/**
	 * @param {object} [options]
	 * ---
	 * @param {string} [options.name]
	 * @param {boolean} [options.abandoned]
	 * @param {boolean} [options.sold]
	 *
	 * @param {Crewmate[]} [options.crew]
	 * @param {number} [options.maxCrew]
	 *
	 * @param {number} [options.maxHp]
	 * @param {number} [options.hp]
	 *
	 * @param {number} [options.priceModifier]
	 * @param {number} [options.sellRate]
	 *
	 * @param {number} [options.baseSpeed]
	 * @param {number} [options.turboSpeed]
	 * @param {number} [options.maxTurbo] Maximum turbo level; fuel spent is the level plus one.
	 *
	 * @param {number} [options.cannons]
	 * @param {number} [options.maxCannons]
	 */
	constructor({
		name = '',
		abandoned = false,
		sold = false,

		crew = [],
		maxCrew = 12,

		maxHp = 0,
		hp = maxHp,

		priceModifier = 1,
		sellRate = 0,

		baseSpeed = 0,
		turboSpeed = 0,
		maxTurbo = 1,

		cannons = 2,
		maxCannons = 6,
	} = {}) {
		this.name = name
		this.abandoned = abandoned
		this.sold = sold

		this.crew = crew
		this.maxCrew = maxCrew

		this.maxHp = maxHp
		this.hp = hp

		this.priceModifier = priceModifier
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
			abandoned: this.abandoned,
			sold: this.sold,

			crew: this.crew.map((crewmate) => crewmate.serialize()),
			maxCrew: this.maxCrew,

			hp: this.hp,
			maxHp: this.maxHp,

			priceModifier: this.priceModifier,
			sellRate: this.sellRate,

			baseSpeed: this.baseSpeed,
			turboSpeed: this.turboSpeed,
			maxTurbo: this.maxTurbo,

			cannons: this.cannons,
			maxCannons: this.maxCannons,
		}
	}

	copy() {
		return new Skyship({
			...this.serialize(),
			crew: this.crew.map((crewmate) => crewmate.copy()),
		})
	}


	/* Getters & Setters: Active, Destroyed, and Sold */
	get destroyed() {return this.hp === 0}
	get active() {return !(this.sold || this.abandoned || this.destroyed)}

	get hp() {return this.#hp}
	set hp(newHp) {
		this.#hp = Math.min(Math.max(0, newHp), this.maxHp)
	}

	get abandoned() {return this.#abandoned}
	set abandoned(wasAbandoned) {
		if (wasAbandoned && (this.destroyed || this.sold)) {
			throw new Error('A destroyed or sold ship cannot be abandoned.')
		}
		else {
			this.#abandoned = !!wasAbandoned
		}
	}

	get sold() {return this.#sold}
	set sold(wasSold) {
		if (wasSold && (this.destroyed || this.abandoned)) {
			throw new Error('A destroyed or abandoned ship cannot be sold.')
		}
		else {
			this.#sold = !!wasSold
		}
	}

	/* Crew Getters */

	get activeCrew() {return this.crew.filter((crewmate) => (crewmate.active))}
	get lostCrew() {return this.crew.filter((crewmate) => (crewmate.dead))}
	get abandonedCrew() {return this.crew.filter((crewmate) => (crewmate.abandoned))}
	get soldCrew() {return this.crew.filter((crewmate) => (crewmate.sold))}

	/* Logic */

	abandonCrewmate(crewmate) {
		if (!this.crew.includes(crewmate) || !crewmate.active) throw new TypeError('Select an active crewmate.')
		crewmate.abandoned = true
	}

	calculateValue() {
		const speedMultiplier = this.baseSpeed + this.turboSpeed * this.maxTurbo / (this.maxTurbo + 1)
		const hullMultiplier = this.hp * this.hp / this.maxHp / 100
		const cannonMultiplier = 1 + this.maxCannons
		const crewMultiplier = this.maxCrew / 12
		return 25 * Math.sqrt(speedMultiplier * hullMultiplier * cannonMultiplier * crewMultiplier + this.priceModifier)
	}

	calculateSpeed(fuel) {
		if (fuel <= 0 || fuel > this.maxTurbo + 1) {
			throw new RangeError(`Fuel provided must be positive and nonzero, and be no greater than maxTurbo + 1 (${this.maxTurbo + 1}).`)
		}
		return this.baseSpeed + this.turboSpeed * (fuel - 1)
	}

	calculateFuel(speed) {
		let fuel = 1
		if (speed !== this.baseSpeed) {
			fuel = (speed - this.baseSpeed) / this.turboSpeed + 1
			fuel = Math.max(1, Math.ceil(fuel))
		}
		if (!Number.isFinite(fuel) || fuel > this.maxTurbo + 1) {
			throw new RangeError(`Required fuel must be finite and no greater than maxTurbo + 1 (${this.maxTurbo + 1}).`)
		}
		return fuel
	}
}

export default Skyship
