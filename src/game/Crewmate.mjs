class Crewmate {
	#lost
	#released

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

		// Private properties, used for gated validators.
		this.#lost = false
		this.#released = false
	}

	/* Getters & Setters: Active, Lost, Released */
	get active() {
		return !this.lost && !this.released
	}

	get released() {
		return this.#released
	}

	set released(wasReleased) {
		if (wasReleased && this.lost) {
			throw new Error('A lost crewmate cannot be released.')
		}
		else {
			this.#released = !!wasReleased
		}
	}

	get lost() {
		return this.#lost
	}

	set lost(wasLost) {
		if (wasLost && this.released) {
			throw new Error('A released crewmate cannot be lost.')
		}
		else {
			this.#lost = !!wasLost
		}
	}
}

export default Crewmate
