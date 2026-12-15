import config from './configuration.mjs'

const objective = (ship) => {
	if ([ship.plating, ship.crew, ship.food, ship.fuel].some((resource) => resource <= 0)) {
		return false
	}
	return ship.odometer >= config.finalMile ? true : null
}

export default objective
