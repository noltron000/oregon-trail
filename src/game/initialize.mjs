import Skyship from './Skyship.mjs'
import config from './configuration.mjs'

const boat = {
	name: 'Salvation',
	crew: 8,
	food: 30,
	fuel: 13,
	gold: 7,
	cannons: 3,
	plating: 2,
	maxWeight: 1000000,
	maxSpeed: 430,
}

const Salvation = new Skyship({
	...boat,
	reactor: config.defaultReactor,
	eatRate: config.hungerLvl,
	odometer: 0,
	duration: 0,
}).snapshot()

export default Salvation
