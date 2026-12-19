const config = {
	// Define weight of each item
	crew: 200, // the weight of a fully equipped sky-sailor
	fuel: 100, // the weight of magical crystals cores, in pounds
	food: 15, // pounds of food & clean water a person eats in a day
	gold: 7, // 100 troy ounces of .99 pure gold, in pounds (worth ±$50,000)
	cannons: 3000, // Weight of cannons
	plating: 3000, // Weight of extra padding

	// Resource Consumption
	hungerLvl: 15, // in pounds

	// Game Settings
	defaultReactor: 2,
	eventRate: 1, // an encounter occurs every turn
	enemyFirepowerAvg: 9,
	enemyGoldAvg: 5,
	finalMile: 1000, // route goal in miles
	//
}

// // initialize game

const market = {
	crew: {label: 'Crew', buyAmount: 1, sellAmount: 1, buyPrice: 50, sellPrice: 5},
	food: {label: 'Food', buyAmount: 20, sellAmount: 30, buyPrice: 2, sellPrice: 1},
	fuel: {label: 'Fuel', buyAmount: 10, sellAmount: 10, buyPrice: 2, sellPrice: 1},
	cannons: {label: 'Cannons', buyAmount: 1, sellAmount: 1, buyPrice: 75, sellPrice: 50},
	plating: {label: 'Plating', buyAmount: 1, sellAmount: 1, buyPrice: 15, sellPrice: 10},
}

export default config
export {market}
