import Game from './Game.mjs'
import eventTypes from './gameEvents.mjs'

const generateEvent = (chance, selection, variation) => {
	return new Game().generateEvent({chance, selection, variation})
}

const resolveAttack = (ship, event, choice, roll) => {
	const game = new Game(ship)
	game.resolveAttack(event, choice, roll)
	return game.serialize()
}

export {eventTypes, generateEvent, resolveAttack}
