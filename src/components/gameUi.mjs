import config from '../data/gameConfig.json' with {type: 'json'}

const shipLabel = (ship, index) => `${ship.name || 'Ship'} (${index + 1})`
const crewLabel = (crewmate, index) => `${crewmate.name || 'Crewmate'} (${index + 1})`

const shipSaleConfirmation = (game, shipIndex, sale) => {
	const ship = game.caravan.fleet[shipIndex]
	const name = shipLabel(ship, shipIndex)
	if (!sale.soldCrew.length && !sale.soldCannons) return `Sell ${name} for ${sale.price} gold?`
	const crewMoves = sale.crewMoves.map(({crewmate, target}) => {
		return `${crewLabel(crewmate, ship.crew.indexOf(crewmate))} to ${shipLabel(target, game.caravan.fleet.indexOf(target))}`
	})
	const cannonMoves = sale.cannonMoves.map(({target, amount}) => {
		return `${amount} to ${shipLabel(target, game.caravan.fleet.indexOf(target))}`
	})
	const soldCrew = sale.soldCrew.map((crewmate) => crewLabel(crewmate, ship.crew.indexOf(crewmate)))
	return `Sell ${name} for ${sale.price} gold?\nCrew moved: ${crewMoves.join(', ') || 'none'}.\n` +
		`Cannons moved: ${cannonMoves.join(', ') || 'none'}.\n` +
		`Crew sold: ${soldCrew.join(', ') || 'none'}.\nCannons sold: ${sale.soldCannons}.`
}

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

export {getVoyageEstimates, getCombatReport, confirmAction, shipLabel, crewLabel, shipSaleConfirmation}
