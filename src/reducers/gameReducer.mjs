import {
	SET_OUT,
	SHOW_MODAL,
	HIDE_MODAL,
	CHECK_GAME_OVER,
	BUY_FOOD,
	SELL_FOOD,
	BUY_SUPPLIES,
	SELL_SUPPLIES,
	SET_REACTOR,
	RESET_GAME,
	ROLL_ENCOUNTER,
	RESOLVE_ENCOUNTER,
} from '../actions/index.mjs'
import Salvation from '../game/initialize.mjs'
import config, {market} from '../game/configuration.mjs'
import {getDepartureError, getWeight, setSail} from '../game/galleon.mjs'
import objective from '../game/game.mjs'
import {generateEvent, resolveAttack} from '../game/encounters.mjs'

const createState = () => {
	return {
		...Salvation,
		modalVisible: false,
		status: null,
		message: '',
		encounter: null,
	}
}

const State = createState()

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

const gameReducer = (OldState = State, action) => {
	const NewState = {...OldState}
	switch (action.type) {
		case SET_OUT: {
			if (OldState.status !== null) {
				return {...OldState, message: 'Start a new expedition before setting sail.'}
			}
			const error = getDepartureError(OldState)
			if (error) {
				return {...OldState, message: error}
			}
			return {...setSail(OldState), message: ''}
		}

		case CHECK_GAME_OVER:
			// check lose conditions before win conditions
			NewState.status = objective(OldState)
			if (NewState.status === false) {
				NewState.message =
					'The expedition ended: crew, food, fuel, or hull plating ran out.'
				NewState.modalVisible = false
			} else if (NewState.status === true) {
				// check win conditions if they did not lose
				NewState.message = `${OldState.name} reached ${config.finalMile.toLocaleString()} miles!`
				NewState.modalVisible = false
			}
			// always return NewState
			return NewState

		case HIDE_MODAL:
			NewState.modalVisible = false
			NewState.encounter = null
			return NewState

		case SHOW_MODAL:
			NewState.modalVisible = OldState.status === null
			return NewState

		case BUY_FOOD:
			return tradeSupplies(OldState, 'food', true)

		case SELL_FOOD:
			return tradeSupplies(OldState, 'food', false)

		case BUY_SUPPLIES:
			return tradeSupplies(OldState, action.payload, true)

		case SELL_SUPPLIES:
			return tradeSupplies(OldState, action.payload, false)

		case SET_REACTOR:
			if (
				!Number.isSafeInteger(action.payload) ||
				action.payload < 1 ||
				action.payload > 6
			) {
				return {...OldState, message: 'Choose a whole number of fuel cores from 1 to 6.'}
			}
			NewState.reactor = action.payload
			NewState.message = ''
			return NewState

		case RESET_GAME:
			return createState()

		case ROLL_ENCOUNTER: {
			if (OldState.status !== null) {
				return OldState
			}
			const event = generateEvent(
				action.payload.chance,
				action.payload.selection,
				action.payload.variation,
			)
			if (!event) {
				return OldState
			}
			if (event.type === 'SHOP' || event.type === 'ATTACK') {
				return {...OldState, encounter: event, modalVisible: true, message: event.text}
			}

			const resource = event.stat
			if (OldState[resource] + event.value < 0) {
				return OldState
			}
			const nextState = {
				...OldState,
				[resource]: OldState[resource] + event.value,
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

		case RESOLVE_ENCOUNTER: {
			if (OldState.encounter?.type !== 'ATTACK') {
				return OldState
			}
			if (!['fight', 'runaway'].includes(action.payload.choice)) {
				return {...OldState, message: 'Choose to fight or run away.'}
			}
			const nextState = resolveAttack(
				OldState,
				OldState.encounter,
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
			return NewState
	}
}

export default gameReducer
