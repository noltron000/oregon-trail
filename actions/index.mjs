const SET_OUT = 'SET_OUT'
const HIDE_MODAL = 'HIDE_MODAL'
const SHOW_MODAL = 'SHOW_MODAL'
const CHECK_GAME_OVER = 'CHECK_GAME_OVER'
const BUY_FOOD = 'BUY_FOOD'
const SELL_FOOD = 'SELL_FOOD'
const BUY_SUPPLIES = 'BUY_SUPPLIES'
const SELL_SUPPLIES = 'SELL_SUPPLIES'
const SET_REACTOR = 'SET_REACTOR'
const RESET_GAME = 'RESET_GAME'

const setOut = () => {
	return {
		type: SET_OUT,
	}
}

const hideModal = () => {
	return {
		type: HIDE_MODAL,
	}
}

const showModal = () => {
	return {
		type: SHOW_MODAL,
	}
}

const buyFood = () => {
	return {
		type: BUY_FOOD,
	}
}

const sellFood = () => {
	return {
		type: SELL_FOOD,
	}
}

const checkGameOver = () => {
	return {
		type: CHECK_GAME_OVER,
	}
}

const buySupplies = (resource) => {
	return {type: BUY_SUPPLIES, payload: resource}
}

const sellSupplies = (resource) => {
	return {type: SELL_SUPPLIES, payload: resource}
}

const setReactor = (reactor) => {
	return {type: SET_REACTOR, payload: reactor}
}

const resetGame = () => {
	return {type: RESET_GAME}
}

export {
	SET_OUT,
	HIDE_MODAL,
	SHOW_MODAL,
	CHECK_GAME_OVER,
	BUY_FOOD,
	SELL_FOOD,
	BUY_SUPPLIES,
	SELL_SUPPLIES,
	SET_REACTOR,
	RESET_GAME,
	setOut,
	hideModal,
	showModal,
	buyFood,
	sellFood,
	checkGameOver,
	buySupplies,
	sellSupplies,
	setReactor,
	resetGame,
}
