import Caravan from '../classes/Caravan.mjs'
import Crewmate from '../classes/Crewmate.mjs'
import Game from '../classes/Game.mjs'
import Skyship from '../classes/Skyship.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}

const createInitialState = () => {
	const game = new Game(Caravan.generateNewCaravan(config.initial.fleetBudget))
	const speedOptions = game.caravan.calculateFleetSpeedOptions()
	if (!Object.hasOwn(speedOptions, game.fuelUse)) game.fuelUse = Number(Object.keys(speedOptions)[0])
	return game
}

const copyCaravan = (caravan) => {
	const fleet = caravan.fleet.map((ship) => {
		const crew = ship.crew.map((crewmate) => {
			const copy = new Crewmate({
				name: crewmate.name,
				hpMax: crewmate.hpMax,
				hp: crewmate.hp,
				attack: crewmate.attack,
			})
			copy.released = crewmate.released
			return copy
		})
		const copy = new Skyship({
			name: ship.name,
			baseSpeed: ship.baseSpeed,
			turboSpeed: ship.turboSpeed,
			maxTurbo: ship.maxTurbo,
			hpMax: ship.hpMax,
			hp: ship.hp,
			cannons: ship.cannons,
			maxCannons: ship.maxCannons,
			crew,
			maxCrew: ship.maxCrew,
		})
		if (ship.sold) copy.sold = true
		return copy
	})
	return new Caravan({
		fleet,
		food: caravan.food,
		fuel: caravan.fuel,
		gold: caravan.gold,
		days: caravan.days,
		distance: caravan.distance,
	})
}

const copyGame = (game) => {
	const copy = new Game(copyCaravan(game.caravan))
	copy.fuelUse = game.fuelUse
	copy.status = game.status
	copy.message = game.message
	copy.log = game.log.map((entry) => ({...entry}))
	copy.encounter = game.encounter ? {...game.encounter} : null
	if (copy.encounter?.enemy) copy.encounter.enemy = copyCaravan(copy.encounter.enemy)
	return copy
}

const gameReducer = (state = createInitialState(), action) => {
	if (action.type === 'RESET_GAME') return createInitialState()
	if (state.status !== null) return state
	if (!['SET_FUEL', 'ADVANCE_DAY', 'RESOLVE_ENCOUNTER', 'TRADE_SUPPLIES', 'REPAIR_HULL', 'HEAL_CREWMATE', 'LEAVE_SHOP'].includes(action.type)) return state

	const game = copyGame(state)
	switch (action.type) {
		case 'SET_FUEL':
			if (!Object.hasOwn(game.caravan.calculateFleetSpeedOptions(), action.payload)) {
				throw new RangeError('Select a valid fuel allocation.')
			}
			game.fuelUse = action.payload
			break
		case 'ADVANCE_DAY':
			game.advanceDay(action.payload.chance, action.payload.shopChance)
			break
		case 'RESOLVE_ENCOUNTER':
			game.resolveEncounter()
			break
		case 'TRADE_SUPPLIES':
			game.recordMessage(game.shop.tradeSupplies(action.payload.resource, action.payload.buying, action.payload.shipIndex, action.payload.crewIndex))
			break
		case 'REPAIR_HULL':
			game.recordMessage(game.shop.repairHull(action.payload.shipIndex))
			break
		case 'HEAL_CREWMATE':
			game.recordMessage(game.shop.healCrewmate(action.payload.shipIndex, action.payload.crewIndex))
			break
		case 'LEAVE_SHOP':
			game.leaveShop()
			break
	}
	return game
}

export {createInitialState}
export default gameReducer
