class Skyship {
	constructor({
		name = '',
		baseSpeed = 0,
		turboSpeed = 0,
		maxTurbo = 1,
		hpMax = 0,
		hp = hpMax,
		cannons = 0,
		crew = [],
	} = {}) {
		this.name = name
		this.baseSpeed = baseSpeed
		this.turboSpeed = turboSpeed
		this.maxTurbo = maxTurbo
		this.hpMax = hpMax
		this.hp = hp
		this.cannons = cannons
		this.crew = crew
	}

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
