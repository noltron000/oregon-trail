import {createGalleon} from './galleon.mjs'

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

const Salvation = createGalleon(boat)

export default Salvation
