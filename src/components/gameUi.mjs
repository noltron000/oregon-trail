import config from '../data/gameConfig.json' with {type: 'json'}

const shipLabel = (ship, index) => `${ship.name || 'Ship'} (${index + 1})`
const crewLabel = (crewmate, index) => `${crewmate.name || 'Crewmate'} (${index + 1})`

const getVoyageEstimates = (game, speedOptions) => {
	const speed = speedOptions[game.fuelUse]
	const foodPerDay = game.caravan.calculateFoodConsumption()
	const remaining = Math.max(0, config.finalMile - game.caravan.distance)
	return {
		speed,
		foodPerDay,
		daysToDestination: speed > 0 ? Math.ceil(remaining / speed) : null,
		foodDays: foodPerDay > 0 ? Math.floor(game.caravan.food / foodPerDay) : null,
		fuelDays: game.fuelUse > 0 ? Math.floor(game.caravan.fuel / game.fuelUse) : null,
	}
}

const getCombatReport = (before, after) => ({
	hullDamage: before.caravan.fleet.reduce((total, ship) => (total + ship.hp), 0) -
		after.caravan.fleet.reduce((total, ship) => (total + ship.hp), 0),
	crewLost: before.caravan.activePartyMembers.length - after.caravan.activePartyMembers.length,
	shipsLost: before.caravan.activeShips.length - after.caravan.activeShips.length,
})

const confirmAction = (message, action, confirm = (prompt) => window.confirm(prompt)) => {
	if (confirm(message)) action()
}

export {getVoyageEstimates, getCombatReport, confirmAction, shipLabel, crewLabel}
