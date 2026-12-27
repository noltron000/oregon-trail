import Caravan from '../classes/Caravan.mjs'
import Game from '../classes/Game.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}

const createInitialState = () => {
	const game = new Game(Caravan.generateNewCaravan(config.initial.fleetBudget))
	const speedOptions = game.caravan.calculateFleetSpeedOptions()
	if (!Object.hasOwn(speedOptions, game.fuelUse)) game.fuelUse = Number(Object.keys(speedOptions)[0])
	return game
}

const gameReducer = (state = createInitialState(), action) => {
	if (action.type === 'RESET_GAME') return createInitialState()
	if (state.status !== null) return state
	if (!['SET_FUEL', 'ADVANCE_DAY', 'RESOLVE_ENCOUNTER', 'TRADE_SUPPLIES', 'REPAIR_HULL', 'HEAL_CREWMATE',
		'MOVE_CREW', 'MOVE_CANNON', 'ABANDON_CREW', 'ABANDON_SHIP', 'SELL_SHIP'].includes(action.type)) return state

	const game = state.copy()
	if (['MOVE_CREW', 'MOVE_CANNON', 'ABANDON_CREW', 'ABANDON_SHIP'].includes(action.type) &&
		game.encounter && game.encounter.type !== 'SHOP') {
		throw new Error('Cannot manage the fleet during an attack.')
	}
	switch (action.type) {
		case 'MOVE_CREW':
		{
			const ship = game.caravan.fleet[action.payload.shipIndex]
			const targetShip = game.caravan.fleet[action.payload.targetShipIndex]
			const crewmate = ship?.crew[action.payload.crewIndex]
			game.caravan.moveCrewmate(ship, crewmate, targetShip)
		}
			game.recordMessage('Moved a crewmate.')
			break
		case 'MOVE_CANNON':
		game.caravan.moveCannon(
			game.caravan.fleet[action.payload.shipIndex],
			game.caravan.fleet[action.payload.targetShipIndex],
		)
			game.recordMessage('Moved a cannon.')
			break
		case 'ABANDON_CREW':
		{
			const ship = game.caravan.fleet[action.payload.shipIndex]
			if (!ship?.active) throw new TypeError('Select an active ship.')
			const crewmate = ship.crew[action.payload.crewIndex]
			if (ship.activeCrew.includes(crewmate) && game.caravan.activePartyMembers.length <= 1) {
				throw new RangeError('Cannot abandon the last active crewmate.')
			}
			ship.abandonCrewmate(crewmate)
		}
			game.recordMessage('Abandoned a crewmate.')
			break
		case 'ABANDON_SHIP':
			game.caravan.abandonShip(game.caravan.fleet[action.payload.shipIndex])
			game.recordMessage('Abandoned a ship.')
			break
		case 'SELL_SHIP':
			game.recordMessage(game.shop.sellShip(action.payload.shipIndex))
			break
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
	}
	if (action.type === 'ABANDON_SHIP' || action.type === 'SELL_SHIP') {
		const speedOptions = game.caravan.calculateFleetSpeedOptions()
		if (Object.keys(speedOptions).length > 0 && !Object.hasOwn(speedOptions, game.fuelUse)) {
			game.fuelUse = Number(Object.keys(speedOptions)[0])
		}
	}
	game.checkDockSupplies()
	return game
}

export {createInitialState}
export default gameReducer
