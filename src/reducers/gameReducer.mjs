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
	}
}

const tradeSupplies = (state, resource, buying) => {
	if (state.status !== null) {
		return {...state, message: 'Start a new expedition before trading.'}
	}
	if (typeof resource !== 'string' || !Object.hasOwn(market, resource)) {
		return {...state, message: 'Choose a supply sold at this dock.'}
	}
	const item = market[resource]
	if (buying && state.gold < item.price) {
		return {...state, message: `Not enough gold to buy ${item.label.toLowerCase()}.`}
	}
	if (!buying && state[resource] < item.sellAmount) {
		return {...state, message: `Not enough ${item.label.toLowerCase()} to sell.`}
	}
	const nextState = {
		...state,
		[resource]: state[resource] + (buying ? item.buyAmount : -item.sellAmount),
		gold: state.gold + (buying ? -item.price : item.price),
		message: '',
	}
	nextState.weight = getWeight(nextState)
	return nextState
}

const finishGame = (state) => {
	const status = objective(state)
	if (status === null) {
		return state
	}

	const resultMessage = status
		? `${state.name} reached ${config.finalMile.toLocaleString()} miles!`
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
		return state
	}
	if (event.type === 'SHOP' || event.type === 'ATTACK') {
		return {...state, encounter: event, modalVisible: true, message: event.text}
	}

	const resource = event.stat
	if (state[resource] + event.value < 0) {
		return state
	}
	const nextState = {
		...state,
		[resource]: state[resource] + event.value,
		message: event.text + Math.abs(event.value),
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
		return {...state, message: error}
	}

	const nextState = finishGame({
		...setSail(state),
		modalVisible: true,
		message: '',
	})
	return applyEncounter(nextState, payload)
}

const gameReducer = (state = createInitialState(), action) => {
	switch (action.type) {
		case 'ADVANCE_DAY':
			return advanceDay(state, action.payload)

		case 'HIDE_MODAL':
			if (state.encounter?.type === 'ATTACK') {
				return state
			}
			return {...state, modalVisible: false, encounter: null}

		case 'SHOW_MODAL':
			return {...state, modalVisible: state.status === null}

		case 'BUY_SUPPLIES':
			return tradeSupplies(state, action.payload, true)

		case 'SELL_SUPPLIES':
			return tradeSupplies(state, action.payload, false)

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

export {createInitialState}
export default gameReducer
