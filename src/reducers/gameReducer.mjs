import Salvation from '../game/initialize.mjs'
import config, {market} from '../game/configuration.mjs'
import {getDepartureError, getWeight, setSail} from '../game/galleon.mjs'
import objective from '../game/game.mjs'
import {generateEvent, resolveAttack} from '../game/encounters.mjs'

const createInitialState = () => {
	return {
		...Salvation,
		modalVisible: false,
		status: null,
		message: '',
		encounter: null,
		log: [{day: 0, text: `${Salvation.name} begins its voyage.`}],
	}
}

const tradeSupplies = (state, resource, buying) => {
	if (typeof resource !== 'string' || !Object.hasOwn(market, resource)) {
		return {...state, message: 'Choose a supply sold at this dock.'}
	}
	const item = market[resource]
	const price = buying ? item.buyPrice : item.sellPrice
	if (buying && state.gold < price) {
		return {...state, message: `Not enough gold to buy ${item.label.toLowerCase()}.`}
	}
	if (!buying && state[resource] < item.sellAmount) {
		return {...state, message: `Not enough ${item.label.toLowerCase()} to sell.`}
	}
	const nextState = {
		...state,
		[resource]: state[resource] + (buying ? item.buyAmount : -item.sellAmount),
		gold: state.gold + (buying ? -item.buyPrice : item.sellPrice),
		message: `${buying ? 'Bought' : 'Sold'} ${buying ? item.buyAmount : item.sellAmount} ${item.label.toLowerCase()}.`,
	}
	nextState.weight = getWeight(nextState)
	if (buying && nextState.weight > nextState.maxWeight) {
		return {...state, message: `Not enough cargo capacity to buy ${item.label.toLowerCase()}.`}
	}
	return nextState
}

const hireCrew = (state) => {
	if (!state.modalVisible || state.encounter?.type !== 'SHOP') {
		return {...state, message: 'Crew can only be hired at a supply dock.'}
	}
	const hired = tradeSupplies(state, 'crew', true)
	return hired.crew === state.crew
		? hired
		: {...hired, message: 'A sky-sailor joined the crew.'}
}

const finishGame = (state) => {
	let status = objective(state)
	const notEnoughFood = state.food < (state.crew * state.eatRate) / config.food
	if (status === null && notEnoughFood) {
		status = false
	}
	if (status === null) {
		return state
	}

	const resultMessage = status
		? `${state.name} reached ${config.finalMile.toLocaleString()} miles!`
		: notEnoughFood && state.food > 0
			? 'The expedition ended: not enough food remains to feed the crew.'
			: 'The expedition ended: crew, food, fuel, or hull plating ran out.'

	return {
		...state,
		status,
		message: status || !state.message ? resultMessage : `${state.message} ${resultMessage}`,
		modalVisible: false,
	}
}

const applyEncounter = (state, {chance, selection, variation}) => {
	if (state.status !== null) {
		return state
	}
	const event = generateEvent(chance, selection, variation)
	if (!event) {
		return finishGame(state)
	}
	if (event.type === 'SHOP' || event.type === 'ATTACK') {
		return {...state, encounter: event, modalVisible: true, message: event.text}
	}

	const resource = event.stat
	const value = Math.max(0, state[resource] + event.value)
	const nextState = {
		...state,
		[resource]: value,
		message: event.text + Math.abs(value - state[resource]),
	}
	nextState.weight = getWeight(nextState)
	return finishGame(nextState)
}

const advanceDay = (state, payload) => {
	if (state.status !== null || state.modalVisible) {
		return state
	}
	const error = getDepartureError(state)
	if (error) {
		const stranded =
			state.crew <= 0 ||
			state.plating <= 0 ||
			state.food < (state.crew * state.eatRate) / config.food ||
			state.fuel < 1 ||
			state.weight > state.maxWeight
		return {
			...state,
			status: stranded ? false : state.status,
			message: error,
			modalVisible: stranded ? false : state.modalVisible,
		}
	}

	return applyEncounter({
		...setSail(state),
		modalVisible: false,
		message: '',
	}, payload)
}

const reduceGame = (state, action) => {
	if (state.status !== null && action.type !== 'RESET_GAME') {
		return state
	}

	switch (action.type) {
		case 'ADVANCE_DAY':
			return advanceDay(state, action.payload)

		case 'HIDE_MODAL':
			if (state.encounter?.type === 'ATTACK') {
				return state
			}
			if (state.weight > state.maxWeight) {
				return {...state, message: 'Cargo is over capacity. Sell supplies before leaving the dock.'}
			}
			return finishGame({...state, modalVisible: false, encounter: null})

		case 'BUY_SUPPLIES':
			return tradeSupplies(state, action.payload, true)

		case 'SELL_SUPPLIES':
			return tradeSupplies(state, action.payload, false)

		case 'HIRE_CREW':
			return hireCrew(state)

		case 'SET_REACTOR':
			if (
				!Number.isSafeInteger(action.payload) ||
				action.payload < 1 ||
				action.payload > 6
			) {
				return {...state, message: 'Choose a whole number of fuel cores from 1 to 6.'}
			}
			return {...state, reactor: action.payload, message: ''}

		case 'RESET_GAME':
			return createInitialState()

		case 'RESOLVE_ENCOUNTER': {
			if (state.encounter?.type !== 'ATTACK') {
				return state
			}
			if (!['fight', 'runaway'].includes(action.payload.choice)) {
				return {...state, message: 'Choose to fight or run away.'}
			}
			const nextState = resolveAttack(
				state,
				state.encounter,
				action.payload.choice,
				action.payload.roll,
			)
			nextState.weight = getWeight(nextState)
			return finishGame(nextState)
		}

		default:
			return state
	}
}

const gameReducer = (state = createInitialState(), action) => {
	const nextState = reduceGame(state, action)
	const logAction = [
		'ADVANCE_DAY',
		'RESOLVE_ENCOUNTER',
		'BUY_SUPPLIES',
		'SELL_SUPPLIES',
		'HIRE_CREW',
	].includes(action.type)
	if (
		nextState !== state &&
		nextState.message &&
		(logAction || (action.type === 'HIDE_MODAL' && nextState.status !== state.status))
	) {
		return {
			...nextState,
			log: [...state.log, {day: nextState.duration, text: nextState.message}].slice(-30),
		}
	}
	return nextState
}

export {createInitialState}
export default gameReducer
