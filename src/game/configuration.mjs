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
	gameCycle: 800, // milliseconds
	eventRate: 0.15, // probability of events
	enemyFirepowerAvg: 5,
	enemyGoldAvg: 50,
	finalMile: 10000, // final goal, in miles
	//
}

// // initialize game

const market = {
	food: {label: 'Food', buyAmount: 20, sellAmount: 30, price: 1},
	fuel: {label: 'Fuel', buyAmount: 10, sellAmount: 10, price: 1},
	cannons: {label: 'Cannons', buyAmount: 1, sellAmount: 1, price: 50},
	plating: {label: 'Plating', buyAmount: 1, sellAmount: 1, price: 10},
}

export default config
export {market}
