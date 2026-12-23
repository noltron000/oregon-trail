import Game from '../game/Game.mjs'
import config from '../game/gameConfig.json' with {type: 'json'}
import Skyship from '../game/Skyship.mjs'

const createInitialState = () => {
	const state = {
		...config.initial,
		log: [{day: 0, text: 'Salvation begins its voyage.'}],
	}
	const skyship = new Skyship(state)
	return new Game(skyship, state)
}

const statesEqual = (left, right) => {
	const keys = new Set([...Object.keys(left), ...Object.keys(right)])
	for (const key of keys) {
		if (key === 'skyship') {
			if (!statesEqual(left.skyship, right.skyship)) return false
		} else if (Array.isArray(left[key]) && Array.isArray(right[key])) {
			if (
				left[key].length !== right[key].length ||
				left[key].some((value, index) => value !== right[key][index])
			) {
				return false
			}
		} else if (left[key] !== right[key]) {
			return false
		}
	}
	return true
}

const gameReducer = (state = createInitialState(), action) => {
	if (action.type === 'RESET_GAME') {
		return createInitialState()
	}
	if (state.status !== null) return state
	const game = new Game(new Skyship(state.skyship), state)
	switch (action.type) {
		case 'ADVANCE_DAY':
			game.advanceDay(action.payload)
			break
		case 'HIDE_MODAL':
			game.leaveDock()
			break
		case 'BUY_SUPPLIES':
			game.tradeSupplies(action.payload, true)
			break
		case 'SELL_SUPPLIES':
			game.tradeSupplies(action.payload, false)
			break
		case 'HIRE_CREW':
			game.hireCrew()
			break
		case 'SET_REACTOR':
			game.setReactor(action.payload)
			break
		case 'RESOLVE_ENCOUNTER':
			if (game.encounter?.type === 'ATTACK') {
				game.resolveAttack(action.payload.choice, action.payload.roll)
			}
			break
		default:
			return state
	}
	const nextState = statesEqual(game.serialize(), state.serialize()) ? state : game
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
		nextState.log = [...state.log, {day: nextState.duration, text: nextState.message}].slice(-30)
	}
	return nextState
}

export {createInitialState}
export default gameReducer
