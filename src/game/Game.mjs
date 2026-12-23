import config from './gameConfig.json' with {type: 'json'}
import items from './items.json' with {type: 'json'}
import gameEvents from './gameEvents.json' with {type: 'json'}

class Game {
	constructor(skyship, state = {}) {
		this.skyship = skyship
		this.odometer = state.odometer ?? 0
		this.duration = state.duration ?? 0
		this.modalVisible = state.modalVisible ?? false
		this.status = state.status ?? null
		this.message = state.message ?? ''
		this.encounter = state.encounter ?? null
		this.log = state.log
	}

	serialize() {
		return {
			...this.skyship.serialize(),
			odometer: this.odometer,
			duration: this.duration,
			modalVisible: this.modalVisible,
			status: this.status,
			message: this.message,
			encounter: this.encounter,
			log: this.log ? [...this.log] : this.log,
		}
	}

	findDepartureError() {
		if (!Number.isSafeInteger(this.skyship.reactor) || this.skyship.reactor < 1 || this.skyship.reactor > 6) {
			return 'Choose a whole number of fuel cores from 1 to 6.'
		}
		if (this.skyship.crew <= 0 || this.skyship.plating <= 0) {
			return 'The ship needs a crew and hull plating to depart.'
		}
		if (this.skyship.food < (this.skyship.crew * this.skyship.eatRate) / items.food.weight) {
			return 'Buy enough food to feed the crew before setting sail.'
		}
		if (this.skyship.fuel < this.skyship.reactor) {
			return 'Buy more fuel or lower the reactor output before setting sail.'
		}
		if (this.skyship.weight > this.skyship.maxWeight) {
			return 'Cargo is over capacity. Sell supplies at the dock before setting sail.'
		}
		return null
	}

	generateEvent({chance, selection, variation}) {
		if (chance >= config.eventRate) {
			return null
		}
		const index = Math.min(Math.floor(selection * gameEvents.length), gameEvents.length - 1)
		const event = gameEvents[index]
		if (event.type !== 'ATTACK') {
			return event
		}
		const factor = 0.7 + 0.6 * variation
		return {
			...event,
			firepower: Math.round(factor * config.enemyFirepowerAvg),
			gold: Math.round(factor * config.enemyGoldAvg),
		}
	}

	resolveAttack(event, choice, roll) {
		const damage =
			choice === 'fight'
				? Math.ceil(Math.max(0, event.firepower * 2 * roll - this.skyship.cannons))
				: Math.ceil(Math.max(0, (event.firepower * roll) / 2))
		const survives = damage < this.skyship.crew

		this.skyship.crew = survives ? this.skyship.crew - damage : 0
		this.skyship.gold =
			choice === 'fight' && survives
				? this.skyship.gold + event.gold
				: this.skyship.gold
		this.encounter = null
		this.modalVisible = false
		this.message = survives
			? choice === 'fight'
				? `${damage} people were killed fighting. Found $${event.gold}.`
				: `${damage} people were killed running away.`
			: choice === 'fight'
				? 'Everybody died in the fight.'
				: 'Everybody died running away.'
		return this
	}

	tradeSupplies(resource, buying) {
		if (
			typeof resource !== 'string' ||
			!Object.hasOwn(items, resource) ||
			typeof items[resource].basePrice !== 'number' ||
			!items[resource].buyAmount ||
			!items[resource].sellAmount
		) {
			this.message = 'Choose a supply sold at this dock.'
			return this
		}

		const item = items[resource]
		const buyPrice = item.basePrice
		const sellPrice = Math.round(item.basePrice * item.sellRate)
		const price = buying ? buyPrice : sellPrice
		if (buying && this.skyship.gold < price) {
			this.message = `Not enough gold to buy ${item.label.toLowerCase()}.`
			return this
		}
		if (!buying && this.skyship[resource] < item.sellAmount) {
			this.message = `Not enough ${item.label.toLowerCase()} to sell.`
			return this
		}

		this.skyship[resource] += buying ? item.buyAmount : -item.sellAmount
		this.skyship.gold += buying ? -buyPrice : sellPrice
		if (buying && this.skyship.weight > this.skyship.maxWeight) {
			this.skyship[resource] -= item.buyAmount
			this.skyship.gold += buyPrice
			this.message = `Not enough cargo capacity to buy ${item.label.toLowerCase()}.`
			return this
		}
		this.message = `${buying ? 'Bought' : 'Sold'} ${buying ? item.buyAmount : item.sellAmount} ${item.label.toLowerCase()}.`
		return this
	}

	hireCrew() {
		if (!this.modalVisible || this.encounter?.type !== 'SHOP') {
			this.message = 'Crew can only be hired at a supply dock.'
			return this
		}
		const crew = this.skyship.crew
		this.tradeSupplies('crew', true)
		if (this.skyship.crew !== crew) {
			this.message = 'A sky-sailor joined the crew.'
		}
		return this
	}

	finishGame() {
		let status = [
			this.skyship.plating,
			this.skyship.crew,
			this.skyship.food,
			this.skyship.fuel,
		].some((resource) => resource <= 0)
			? false
			: this.odometer >= config.finalMile
				? true
				: null

		const notEnoughFood =
			this.skyship.food < (this.skyship.crew * this.skyship.eatRate) / items.food.weight
		if (status === null && notEnoughFood) status = false
		if (status === null) return this

		const resultMessage = status
			? `${this.skyship.name} reached ${config.finalMile.toLocaleString()} miles!`
			: notEnoughFood && this.skyship.food > 0
				? 'The expedition ended: not enough food remains to feed the crew.'
				: 'The expedition ended: crew, food, fuel, or hull plating ran out.'
		this.status = status
		this.message = status || !this.message ? resultMessage : `${this.message} ${resultMessage}`
		this.modalVisible = false
		return this
	}

	applyEncounter(payload) {
		if (this.status !== null) return this

		const event = this.generateEvent(payload)
		if (!event) return this.finishGame()

		if (event.type === 'SHOP' || event.type === 'ATTACK') {
			this.encounter = event
			this.modalVisible = true
			this.message = event.text
			return this
		}

		const previous = this.skyship[event.stat]
		this.skyship[event.stat] = Math.max(0, previous + event.value)
		this.message = event.text + Math.abs(this.skyship[event.stat] - previous)
		return this.finishGame()
	}

	advanceDay(payload) {
		if (this.status !== null || this.modalVisible) return this

		const error = this.findDepartureError()
		if (error != null) {
			const stranded =
				this.skyship.crew <= 0 ||
				this.skyship.plating <= 0 ||
				this.skyship.food < (this.skyship.crew * this.skyship.eatRate) / items.food.weight ||
				this.skyship.fuel < 1 ||
				this.skyship.weight > this.skyship.maxWeight
			this.status = stranded ? false : this.status
			this.message = error
			this.modalVisible = stranded ? false : this.modalVisible
			return this
		}

		this.skyship.setSail()
		this.duration += 1
		this.odometer = Math.min(
			config.finalMile,
			this.odometer + this.skyship.speed,
		)
		this.modalVisible = false
		this.message = ''
		return this.applyEncounter(payload)
	}

	reduce(action) {
		if (this.status !== null && action.type !== 'RESET_GAME') {
			return this
		}
		switch (action.type) {
			case 'ADVANCE_DAY':
				return this.advanceDay(action.payload)
			case 'HIDE_MODAL':
				if (this.encounter?.type === 'ATTACK') {
					return this
				}
				if (this.skyship.weight > this.skyship.maxWeight) {
					this.message = 'Cargo is over capacity. Sell supplies before leaving the dock.'
					return this
				}
				this.modalVisible = false
				this.encounter = null
				return this.finishGame()
			case 'BUY_SUPPLIES':
				return this.tradeSupplies(action.payload, true)
			case 'SELL_SUPPLIES':
				return this.tradeSupplies(action.payload, false)
			case 'HIRE_CREW':
				return this.hireCrew()
			case 'SET_REACTOR':
				if (
					!Number.isSafeInteger(action.payload) ||
					action.payload < 1 ||
					action.payload > 6
				) {
					this.message = 'Choose a whole number of fuel cores from 1 to 6.'
					return this
				}
				this.skyship.reactor = action.payload
				this.message = ''
				return this
			case 'RESOLVE_ENCOUNTER': {
				if (this.encounter?.type !== 'ATTACK') {
					return this
				}
				if (!['fight', 'runaway'].includes(action.payload.choice)) {
					this.message = 'Choose to fight or run away.'
					return this
				}
				this.resolveAttack(this.encounter, action.payload.choice, action.payload.roll)
				return this.finishGame()
			}
			default:
				return this
		}
	}
}

export default Game
