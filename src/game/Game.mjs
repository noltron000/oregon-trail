import config, {market} from './configuration.mjs'
import gameEvents from './gameEvents.mjs'

class Game {
	constructor(state = {}) {
		Object.assign(this, state)
	}

	snapshot() {
		return {
			...this,
			log: this.log ? [...this.log] : this.log,
		}
	}

	getWeight() {
		return (
			this.crew * config.crew +
			this.fuel * config.fuel +
			this.food * config.food +
			this.gold * config.gold +
			this.cannons * config.cannons +
			this.plating * config.plating
		)
	}

	refreshWeight() {
		this.weight = this.getWeight()
	}

	getSpeed() {
		return Math.round((this.maxSpeed * this.reactor) / 6)
	}

	getDepartureError() {
		if (!Number.isSafeInteger(this.reactor) || this.reactor < 1 || this.reactor > 6) {
			return 'Choose a whole number of fuel cores from 1 to 6.'
		}
		if (this.crew <= 0 || this.plating <= 0) {
			return 'The ship needs a crew and hull plating to depart.'
		}
		if (this.food < (this.crew * this.eatRate) / config.food) {
			return 'Buy enough food to feed the crew before setting sail.'
		}
		if (this.fuel < this.reactor) {
			return 'Buy more fuel or lower the reactor output before setting sail.'
		}
		if (this.getWeight() > this.maxWeight) {
			return 'Cargo is over capacity. Sell supplies at the dock before setting sail.'
		}
		return null
	}

	setSail() {
		const error = this.getDepartureError()
		if (error) {
			throw new RangeError(error)
		}
		this.food = Math.max(0, this.food - (this.crew * this.eatRate) / config.food)
		this.fuel -= this.reactor
		this.speed = this.getSpeed()
		this.duration += 1
		this.odometer = Math.min(config.finalMile, this.odometer + this.speed)
		this.refreshWeight()
		return this
	}

	objective() {
		if ([this.plating, this.crew, this.food, this.fuel].some((resource) => resource <= 0)) {
			return false
		}
		return this.odometer >= config.finalMile ? true : null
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
				? Math.ceil(Math.max(0, event.firepower * 2 * roll - this.cannons))
				: Math.ceil(Math.max(0, (event.firepower * roll) / 2))
		const survives = damage < this.crew
		this.crew = survives ? this.crew - damage : 0
		if (choice === 'fight' && survives) {
			this.gold += event.gold
		}
		this.encounter = null
		this.modalVisible = false
		this.message = survives
			? choice === 'fight'
				? `${damage} people were killed fighting. Found $${event.gold}.`
				: `${damage} people were killed running away.`
			: choice === 'fight'
				? 'Everybody died in the fight.'
				: 'Everybody died running away.'
		this.refreshWeight()
		return this
	}

	tradeSupplies(resource, buying) {
		if (typeof resource !== 'string' || !Object.hasOwn(market, resource)) {
			this.message = 'Choose a supply sold at this dock.'
			return this
		}
		const item = market[resource]
		const price = buying ? item.buyPrice : item.sellPrice
		if (buying && this.gold < price) {
			this.message = `Not enough gold to buy ${item.label.toLowerCase()}.`
			return this
		}
		if (!buying && this[resource] < item.sellAmount) {
			this.message = `Not enough ${item.label.toLowerCase()} to sell.`
			return this
		}
		this[resource] += buying ? item.buyAmount : -item.sellAmount
		this.gold += buying ? -item.buyPrice : item.sellPrice
		this.refreshWeight()
		if (buying && this.weight > this.maxWeight) {
			this[resource] -= item.buyAmount
			this.gold += item.buyPrice
			this.refreshWeight()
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
		const previousCrew = this.crew
		this.tradeSupplies('crew', true)
		if (this.crew !== previousCrew) {
			this.message = 'A sky-sailor joined the crew.'
		}
		return this
	}

	finishGame() {
		let status = this.objective()
		const notEnoughFood = this.food < (this.crew * this.eatRate) / config.food
		if (status === null && notEnoughFood) {
			status = false
		}
		if (status === null) {
			return this
		}
		const resultMessage = status
			? `${this.name} reached ${config.finalMile.toLocaleString()} miles!`
			: notEnoughFood && this.food > 0
				? 'The expedition ended: not enough food remains to feed the crew.'
				: 'The expedition ended: crew, food, fuel, or hull plating ran out.'
		this.status = status
		this.message = status || !this.message ? resultMessage : `${this.message} ${resultMessage}`
		this.modalVisible = false
		return this
	}

	applyEncounter(payload) {
		if (this.status !== null) {
			return this
		}
		const event = this.generateEvent(payload)
		if (!event) {
			return this.finishGame()
		}
		if (event.type === 'SHOP' || event.type === 'ATTACK') {
			this.encounter = event
			this.modalVisible = true
			this.message = event.text
			return this
		}
		const previous = this[event.stat]
		this[event.stat] = Math.max(0, previous + event.value)
		this.message = event.text + Math.abs(this[event.stat] - previous)
		this.refreshWeight()
		return this.finishGame()
	}

	advanceDay(payload) {
		if (this.status !== null || this.modalVisible) {
			return this
		}
		const error = this.getDepartureError()
		if (error) {
			const stranded =
				this.crew <= 0 ||
				this.plating <= 0 ||
				this.food < (this.crew * this.eatRate) / config.food ||
				this.fuel < 1 ||
				this.weight > this.maxWeight
			this.status = stranded ? false : this.status
			this.message = error
			this.modalVisible = stranded ? false : this.modalVisible
			return this
		}
		this.setSail()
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
				if (this.weight > this.maxWeight) {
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
				this.reactor = action.payload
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
