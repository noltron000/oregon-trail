import config from './configuration.mjs'
import Game from './Game.mjs'

const createGalleon = (boat) => ({
	...boat,
	reactor: config.defaultReactor,
	eatRate: config.hungerLvl,
	odometer: 0,
	duration: 0,
	weight: getWeight(boat),
	speed: 0,
})

const getWeight = (ship) => {
	return new Game(ship).getWeight()
}

const getSpeed = (ship) => {
	return new Game(ship).getSpeed()
}

const getDepartureError = (ship) => {
	return new Game(ship).getDepartureError()
}

const setSail = (ship) => {
	const game = new Game(ship)
	game.setSail()
	return game.snapshot()
}

export {createGalleon, getWeight, getSpeed, getDepartureError, setSail}
