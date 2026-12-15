const SET_OUT = 'SET_OUT'
const HIDE_MODAL = 'HIDE_MODAL'
const SHOW_MODAL = 'SHOW_MODAL'
const CHECK_GAME_OVER = 'CHECK_GAME_OVER'
const BUY_FOOD = 'BUY_FOOD'
const SELL_FOOD = 'SELL_FOOD'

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

export {
	SET_OUT,
	HIDE_MODAL,
	SHOW_MODAL,
	CHECK_GAME_OVER,
	BUY_FOOD,
	SELL_FOOD,
	setOut,
	hideModal,
	showModal,
	buyFood,
	sellFood,
	checkGameOver,
}
