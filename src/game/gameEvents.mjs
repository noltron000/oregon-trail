const gameEvents = [
	{type: 'STAT_CHANGE', notification: 'negative', stat: 'crew', value: -3, text: 'Spoiled galley rations claimed crew: '},
	{type: 'STAT_CHANGE', notification: 'negative', stat: 'crew', value: -4, text: 'A fever swept the lower decks. Crew lost: '},
	{type: 'STAT_CHANGE', notification: 'negative', stat: 'food', value: -10, text: 'A rat infestation ruined provisions: '},
	{type: 'STAT_CHANGE', notification: 'negative', stat: 'gold', value: -5, text: 'A stowaway stole gold: '},
	{type: 'STAT_CHANGE', notification: 'negative', stat: 'fuel', value: -10, text: 'A reactor leak consumed fuel crystals: '},
	{type: 'STAT_CHANGE', notification: 'positive', stat: 'food', value: 5, text: 'A floating garden supplied provisions: '},
	{type: 'STAT_CHANGE', notification: 'positive', stat: 'food', value: 5, text: 'A passing skyfarer shared provisions: '},
	{type: 'STAT_CHANGE', notification: 'positive', stat: 'fuel', value: 5, text: 'A drifting wreck yielded fuel crystals: '},
	{type: 'SHOP', notification: 'neutral', text: 'You have found a supply dock.'},
	{type: 'SHOP', notification: 'neutral', text: 'You have found a supply dock.'},
	{type: 'SHOP', notification: 'neutral', text: 'Smugglers sell various supplies.'},
	{type: 'ATTACK', notification: 'negative', text: 'Sky bandits are attacking you.'},
	{type: 'ATTACK', notification: 'negative', text: 'Sky bandits are attacking you.'},
	{type: 'ATTACK', notification: 'negative', text: 'Sky bandits are attacking you.'},
]

export default gameEvents
