import config from './configuration.mjs'

const createGalleon = (boat) => {
	return {
		// Boat Name
		name: boat.name,

		// Boat Stock
		crew: boat.crew,
		food: boat.food,
		fuel: boat.fuel,
		gold: boat.gold,
		cannons: boat.cannons,
		plating: boat.plating,

		// Persistant Delta Variables
		reactor: 3, // amount of fuel used in reactor for today
		eatRate: config.hungerLvl, // amount of food fed to the crewmates

		// Boat space-time continuum
		odometer: 0, // current mile
		duration: 0, // current day

		// Boat properties
		weight: getWeight(boat),
		speed: 0, // updated variable
		maxWeight: boat.maxWeight, // default 1,000,000 lbs
		maxSpeed: boat.maxSpeed, // usually 60 mpd
	}
}

const getWeight = (ship) => {
	const newWeight = // calculating new weight
		ship.crew * config.crew +
		ship.fuel * config.fuel +
		ship.food * config.food +
		ship.gold * config.gold +
		ship.cannons * config.cannons +
		ship.plating * config.plating
	return newWeight
}

const getSpeed = (ship) => {
	const newSpeed = // calculating new speed
		(ship.maxSpeed * ship.reactor) / 6
	return newSpeed
}

const getDepartureError = (ship) => {
	if (!Number.isSafeInteger(ship.reactor) || ship.reactor < 1 || ship.reactor > 6) {
		return 'Choose a whole number of fuel cores from 1 to 6.'
	}
	if (ship.crew <= 0 || ship.plating <= 0) {
		return 'The ship needs a crew and hull plating to depart.'
	}
	if (ship.food < (ship.crew * ship.eatRate) / config.food) {
		return 'Buy enough food to feed the crew before setting sail.'
	}
	if (ship.fuel < ship.reactor) {
		return 'Buy more fuel or lower the reactor output before setting sail.'
	}
	if (getWeight(ship) > ship.maxWeight) {
		return 'Cargo is over capacity. Sell supplies at the dock before setting sail.'
	}
	return null
}

const setSail = (ship) => {
	const error = getDepartureError(ship)
	if (error) {
		throw new RangeError(error)
	}
	const nextShip = {...ship}

	// Ensure everyone is fed
	nextShip.food = Math.max(0, ship.food - (ship.crew * ship.eatRate) / config.food)

	// Check if you would like to drop anything
	nextShip.weight = getWeight(nextShip)

	// Set up the reactor speed
	nextShip.speed = getSpeed(ship)
	nextShip.fuel -= ship.reactor

	// update time and distances
	nextShip.duration += 1
	nextShip.odometer += nextShip.speed
	nextShip.weight = getWeight(nextShip)
	return nextShip
}

export {createGalleon, getWeight, getSpeed, getDepartureError, setSail}
