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

const gameReducer = (state = createInitialState(), action) => {
	switch (action.type) {
		case 'SET_OUT': {
			if (state.status !== null) {
				return {...state, message: 'Start a new expedition before setting sail.'}
			}
			const error = getDepartureError(state)
			if (error) {
				return {...state, message: error}
			}
			return {...setSail(state), message: ''}
		}

		case 'CHECK_GAME_OVER': {
			const status = objective(state)
			if (status === false) {
				return {
					...state,
					status,
					message: 'The expedition ended: crew, food, fuel, or hull plating ran out.',
					modalVisible: false,
				}
			}
			if (status === true) {
				return {
					...state,
					status,
					message: `${state.name} reached ${config.finalMile.toLocaleString()} miles!`,
					modalVisible: false,
				}
			}
			return state.status === null ? state : {...state, status}
		}

		case 'HIDE_MODAL':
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

		case 'ROLL_ENCOUNTER': {
			if (state.status !== null) {
				return state
			}
			const event = generateEvent(
				action.payload.chance,
				action.payload.selection,
				action.payload.variation,
			)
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
			const status = objective(nextState)
			if (status === false) {
				nextState.status = false
				nextState.modalVisible = false
				nextState.message +=
					' The expedition ended: crew, food, fuel, or hull plating ran out.'
			}
			return nextState
		}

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
			if (objective(nextState) === false) {
				nextState.status = false
				nextState.message +=
					' The expedition ended: crew, food, fuel, or hull plating ran out.'
			}
			return nextState
		}

		default:
			return state
	}
}

export {createInitialState}
export default gameReducer
