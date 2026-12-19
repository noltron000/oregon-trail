import config from './configuration.mjs'

const eventTypes = [
	{
		type: 'STAT-CHANGE',
		notification: 'negative',
		stat: 'crew',
		value: -3,
		text: 'Spoiled galley rations claimed crew: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'negative',
		stat: 'crew',
		value: -4,
		text: 'A fever swept the lower decks. Crew lost: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'negative',
		stat: 'food',
		value: -10,
		text: 'A rat infestation ruined provisions: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'negative',
		stat: 'gold',
		value: -5,
		text: 'A stowaway stole gold: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'negative',
		stat: 'fuel',
		value: -10,
		text: 'A reactor leak consumed fuel crystals: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'positive',
		stat: 'food',
		value: 5,
		text: 'A floating garden supplied provisions: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'positive',
		stat: 'food',
		value: 5,
		text: 'A passing skyfarer shared provisions: ',
	},
	{
		type: 'STAT-CHANGE',
		notification: 'positive',
		stat: 'fuel',
		value: 5,
		text: 'A drifting wreck yielded fuel crystals: ',
	},
	{type: 'SHOP', notification: 'neutral', text: 'You have found a supply dock.'},
	{type: 'SHOP', notification: 'neutral', text: 'You have found a supply dock.'},
	{type: 'SHOP', notification: 'neutral', text: 'Smugglers sell various supplies.'},
	{type: 'ATTACK', notification: 'negative', text: 'Sky bandits are attacking you.'},
	{type: 'ATTACK', notification: 'negative', text: 'Sky bandits are attacking you.'},
	{type: 'ATTACK', notification: 'negative', text: 'Sky bandits are attacking you.'},
]

const generateEvent = (chance, selection, variation) => {
	if (chance >= config.eventRate) {
		return null
	}

	const index = Math.min(Math.floor(selection * eventTypes.length), eventTypes.length - 1)
	const event = eventTypes[index]
	if (event.type !== 'ATTACK') {
		return event
	}

	const factor = 0.7 + 0.6 * variation
	return {
		...event,
		firepower: Math.round(factor * config.enemyFirepowerAvg),
		gold: Math.round(factor * config.enemyGoldAvg),
	}
}

const resolveAttack = (ship, event, choice, roll) => {
	const damage =
		choice === 'fight'
			? Math.ceil(Math.max(0, event.firepower * 2 * roll - ship.cannons))
			: Math.ceil(Math.max(0, (event.firepower * roll) / 2))
	const survives = damage < ship.crew

	return {
		...ship,
		crew: survives ? ship.crew - damage : 0,
		gold: choice === 'fight' && survives ? ship.gold + event.gold : ship.gold,
		encounter: null,
		modalVisible: false,
		message: survives
			? choice === 'fight'
				? `${damage} people were killed fighting. Found $${event.gold}.`
				: `${damage} people were killed running away.`
			: choice === 'fight'
				? 'Everybody died in the fight.'
				: 'Everybody died running away.',
	}
}

export {eventTypes, generateEvent, resolveAttack}
