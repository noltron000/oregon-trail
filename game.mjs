import config from './configuration.mjs'

const objective = (ship) => {
	// First check situations where the player has lost.
	if (ship.plating <= 0) {
		// ran out of hull plating
		return false
	} else if (ship.crew <= 0) {
		// ran out of crew
		return false
	} else if (ship.food <= 0) {
		// ran out of food
		return false
	} else if (ship.fuel <= 0) {
		// ran out of fuel
		return false
	}
	// now check if the player could have won the game.
	else if (ship.odometer >= config.finalMile) {
		// you have won!
		return true
	} else {
		// nothing has happened
		return null
	}
}

export default objective
