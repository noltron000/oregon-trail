import Game from '../game/Game.mjs'
import config from '../game/configuration.mjs'
import Skyship from '../game/Skyship.mjs'

const createInitialState = () => {
	const state = {
		name: 'Salvation',
		crew: 8,
		food: 30,
		fuel: 13,
		gold: 7,
		cannons: 3,
		plating: 2,
		maxWeight: 1000000,
		maxSpeed: 430,
		reactor: config.defaultReactor,
		eatRate: config.hungerLvl,
		odometer: 0,
		duration: 0,
		modalVisible: false,
		status: null,
		message: '',
		encounter: null,
		log: [{day: 0, text: 'Salvation begins its voyage.'}],
	}
	const skyship = new Skyship(state)
	return new Game(skyship, state).serialize()
}

const statesEqual = (left, right) => {
	const keys = new Set([...Object.keys(left), ...Object.keys(right)])
	for (const key of keys) {
		if (Array.isArray(left[key]) && Array.isArray(right[key])) {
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
	const game = new Game(new Skyship(state), state)
	game.reduce(action)
	const nextState = statesEqual(game.serialize(), state) ? state : game.serialize()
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
