import config from './configuration.mjs'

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
	return (
		ship.crew * config.crew +
		ship.fuel * config.fuel +
		ship.food * config.food +
		ship.gold * config.gold +
		ship.cannons * config.cannons +
		ship.plating * config.plating
	)
}

const getSpeed = (ship) => {
	return Math.round((ship.maxSpeed * ship.reactor) / 6)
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
	const speed = getSpeed(ship)
	const nextShip = {
		...ship,
		food: Math.max(0, ship.food - (ship.crew * ship.eatRate) / config.food),
		fuel: ship.fuel - ship.reactor,
		speed,
		duration: ship.duration + 1,
		odometer: Math.min(config.finalMile, ship.odometer + speed),
	}
	nextShip.weight = getWeight(nextShip)
	return nextShip
}

export {createGalleon, getWeight, getSpeed, getDepartureError, setSail}
