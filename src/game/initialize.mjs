import {createGalleon} from './galleon.mjs'

const boat = {
	name: 'Salvation',
	crew: 12,
	food: 90,
	fuel: 40,
	gold: 50,
	cannons: 3,
	plating: 3,
	maxWeight: 1000000,
	maxSpeed: 430,
}

const Salvation = createGalleon(boat)

export default Salvation
