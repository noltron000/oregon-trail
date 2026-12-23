import Caravan from './Caravan.mjs'

class Game {
	constructor(caravan) {
		this.caravan = caravan ?? new Caravan()
	}
}

export default Game
