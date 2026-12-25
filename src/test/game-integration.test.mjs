import assert from 'node:assert/strict'
import {test} from 'node:test'
import Caravan from '../classes/Caravan.mjs'
import Crewmate from '../classes/Crewmate.mjs'
import Game from '../classes/Game.mjs'
import Skyship from '../classes/Skyship.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}
import ships from '../data/ships.json' with {type: 'json'}
import reducer, {createInitialState} from '../reducers/gameReducer.mjs'

const createFixture = () => new Game(new Caravan({
	fleet: [new Skyship({
		name: 'Salvation', baseSpeed: 100, turboSpeed: 50, maxTurbo: 6, hpMax: 20,
		crew: Array.from({length: 8}, () => new Crewmate()),
	})],
	food: 2000, fuel: 40, gold: 7,
}))

test('starting fleets use the budget and provide crew and fuel', (context) => {
	const random = context.mock.method(Math, 'random', () => 0)
	const presets = Object.values(ships).flat()
	for (const value of [0, 0.125, 0.999]) {
		random.mock.mockImplementation(() => value)
		const game = createInitialState()
		const fleet = game.caravan.fleet
		const cost = fleet.reduce((total, ship) => {
			const preset = presets.find(({name}) => (name === ship.name))
			assert.ok(preset)
			assert.deepEqual([ship.hpMax, ship.cannons, ship.maxCannons, ship.maxCrew],
				[preset.hpMax, preset.cannons, preset.maxCannons, preset.maxCrew])
			return total + preset.basePrice
		}, 0)
		assert.ok(cost <= 500 && presets.every(({basePrice}) => (basePrice > 500 - cost)))
		assert.equal(game.caravan.activePartyMembers.length, 2 + 2 * fleet.length)
		assert.ok(fleet.every((ship) => (ship.activeCrew.length >= 2 && ship.activeCrew.length <= ship.maxCrew)))
		assert.equal(game.caravan.fuel, 10 * fleet.length + 10)
		assert.equal(game.caravan.gold, 7)
		assert.equal(game.findDepartureError(), null)
		if (value === 0.125) assert.equal(fleet.length, 1)
		if (value === 0.999) assert.ok(new Set(fleet.map(({name}) => name)).size < fleet.length)
		const reset = reducer(game, {type: 'RESET_GAME'})
		assert.notEqual(reset, game)
		assert.equal(reset.caravan.activePartyMembers.length, 2 + 2 * reset.caravan.fleet.length)
		fleet[0].hp = 0
		assert.deepEqual(game.caravan.calculateFleetSpeedOptions(),
			new Caravan({fleet: fleet.slice(1)}).calculateFleetSpeedOptions())
	}
})

test('caravan generation accepts a fleet budget and rejects invalid budgets', (context) => {
	context.mock.method(Math, 'random', () => 0)
	const caravan = Caravan.generateNewCaravan(70)
	assert.ok(caravan instanceof Caravan)
	assert.ok(caravan.fleet[0] instanceof Skyship && caravan.fleet[0].name === 'Sloop')
	assert.equal(caravan.fleet.length, 1)
	assert.equal(caravan.activePartyMembers.length, 4)
	assert.throws(() => Caravan.generateNewCaravan(69), /cannot afford.*ship/)
	for (const budget of [-1, NaN, Infinity]) {
		assert.throws(() => Caravan.generateNewCaravan(budget), /nonnegative finite/)
	}
})

test('travel uses caravan supplies and preserves the previous state', () => {
	const initial = createFixture()
	const ship = new Skyship()
	const selected = reducer(initial, {type: 'SET_FUEL', payload: 3})
	const next = reducer(selected, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}})

	assert.deepEqual([ship.cannons, ship.maxCannons, ship.maxCrew], [2, 6, 12])
	assert.deepEqual([initial.caravan.fleet[0].cannons, initial.caravan.fleet[0].maxCannons], [2, 6])
	assert.equal(initial.caravan.days, 0)
	assert.equal(initial.fuelUse, 2)
	assert.equal(next.caravan.days, 1)
	assert.equal(next.caravan.distance, 200)
	assert.equal(next.caravan.food, 1976)
	assert.equal(next.caravan.fuel, 37)
	assert.equal(next.log.at(-1).text, next.message)
	assert.equal(reducer(next, {type: 'UNKNOWN'}), next)
})

test('attack encounters use both combat classes without mutating the previous state', (context) => {
	context.mock.method(Math, 'random', () => 0.5)
	const encounter = reducer(createFixture(), {type: 'ADVANCE_DAY', payload: {chance: 0, shopChance: 0}})
	assert.equal(encounter.encounter.type, 'ATTACK')
	const cost = encounter.encounter.enemy.fleet.reduce((total, ship) => total + ship.basePrice, 0)
	assert.ok(cost <= config.enemy.fleetBudget && Object.values(ships).flat()
		.every(({basePrice}) => basePrice > config.enemy.fleetBudget - cost))
	encounter.encounter.enemy = new Caravan({fleet: Array.from({length: 2}, () => new Skyship({
		hpMax: 10, cannons: 1, crew: Array.from({length: 3}, () => new Crewmate()),
	}))})
	assert.match(encounter.findDepartureError(), /encounter/i)

	const next = reducer(encounter, {type: 'RESOLVE_ENCOUNTER'})
	assert.equal(next.encounter, null)
	assert.equal(next.status, null)
	assert.equal(next.caravan.fleet[0].hp, 18)
	const foodConsumption = next.caravan.calculateFoodConsumption()
	next.caravan.activePartyMembers[0].hp = 0
	assert.equal(next.caravan.calculateFoodConsumption(), foodConsumption - 3)
	assert.equal(encounter.caravan.fleet[0].hp, 20)
	assert.equal(encounter.encounter.enemy.activePartyMembers.length, 6)
})

test('a destroyed player ship ends the expedition', (context) => {
	context.mock.method(Math, 'random', () => 0.5)
	const encounter = reducer(createFixture(), {type: 'ADVANCE_DAY', payload: {chance: 0, shopChance: 1}})
	encounter.encounter.enemy.fleet[0].cannons = 20

	const next = reducer(encounter, {type: 'RESOLVE_ENCOUNTER'})
	assert.equal(next.status, false)
	assert.equal(next.caravan.activeShips.length, 0)
	assert.equal(next.caravan.activePartyMembers.length, 0)
	assert.equal(encounter.caravan.activeShips.length, 1)
})

test('voyages can reach the destination or run out of supplies and restart', () => {
	let game = createFixture()
	while (game.status === null) {
		game = reducer(game, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}})
	}
	assert.equal(game.status, true)
	assert.ok(game.caravan.distance >= 1000)

	const reset = reducer(game, {type: 'RESET_GAME'})
	assert.equal(reset.status, null)
	assert.equal(reset.caravan.days, 0)
	reset.caravan.fleet = createFixture().caravan.fleet
	reset.fuelUse = 2
	reset.caravan.fuel = 1
	const selected = reducer(reset, {type: 'SET_FUEL', payload: 1})
	const depleted = reducer(selected, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}})
	assert.equal(depleted.status, false)
	assert.equal(reset.caravan.fuel, 1)
})

test('a shop trades supplies and preserves previous caravan states', () => {
	const shop = reducer(createFixture(), {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 0}})
	assert.equal(shop.encounter.type, 'SHOP')
	assert.match(shop.findDepartureError(), /encounter/i)
	const trade = (state, resource, buying) => reducer(state, {
		type: 'TRADE_SUPPLIES', payload: {resource, buying, shipIndex: 0, crewIndex: 0},
	})
	const food = trade(shop, 'food', true)
	assert.equal(food.caravan.food, 1996)
	assert.equal(food.caravan.gold, 5)
	const fuel = trade(food, 'fuel', true)
	assert.equal(fuel.caravan.fuel, 48)
	assert.equal(fuel.caravan.gold, 3)
	const sold = trade(trade(fuel, 'food', false), 'fuel', false)
	assert.equal(sold.caravan.food, 1966)
	assert.equal(sold.caravan.fuel, 38)
	assert.equal(sold.caravan.gold, 5)
	assert.equal(shop.caravan.food, 1976)
	assert.equal(shop.caravan.gold, 7)
	assert.equal(reducer(sold, {type: 'LEAVE_SHOP'}).encounter, null)
	assert.throws(() => trade(createFixture(), 'food', true), /not at a shop/)
})

test('shop actions target the selected ship and active crewmate', () => {
	const shop = reducer(createFixture(), {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 0}})
	shop.caravan.gold = 200
	shop.caravan.fleet[0].hp = 10
	shop.caravan.fleet[0].maxCannons = 3
	shop.caravan.fleet[0].maxCrew = 9
	shop.caravan.fleet[0].crew[0].hp = 4
	shop.caravan.fleet[0].crew.push(new Crewmate({hp: 0}))
	shop.caravan.fleet.push(new Skyship({
		hpMax: 10, hp: 2, crew: [new Crewmate({hpMax: 10, hp: 3})],
	}))
	const trade = (state, resource, buying, crewIndex = 0) => reducer(state, {
		type: 'TRADE_SUPPLIES', payload: {resource, buying, shipIndex: 0, crewIndex},
	})
	let next = trade(shop, 'cannons', true)
	assert.equal(next.caravan.fleet[0].cannons, 3)
	assert.equal(next.caravan.fleet[0].maxCannons, 3)
	assert.throws(() => trade(next, 'cannons', true), /cannon capacity/)
	assert.equal(next.caravan.gold, 125)
	next = trade(next, 'cannons', false)
	next = trade(next, 'crew', true)
	assert.equal(next.caravan.fleet[0].maxCrew, 9)
	assert.throws(() => trade(next, 'crew', true), /crew capacity/)
	assert.equal(next.caravan.gold, 172)
	next = trade(next, 'crew', false, 1)
	assert.equal(trade(next, 'crew', true).caravan.fleet[0].activeCrew.length, 9)
	next = reducer(next, {type: 'REPAIR_HULL', payload: {shipIndex: 0}})
	next = reducer(next, {type: 'HEAL_CREWMATE', payload: {shipIndex: 0, crewIndex: 0}})
	assert.equal(next.caravan.gold, 148)
	assert.equal(next.caravan.fleet[0].hp, 15)
	assert.equal(next.caravan.fleet[0].crew[0].hp, 9)
	assert.equal(next.caravan.fleet[0].crew[1].released, true)
	assert.equal(next.caravan.activePartyMembers.length, 9)
	next = reducer(next, {type: 'REPAIR_HULL', payload: {shipIndex: 1}})
	next = reducer(next, {type: 'HEAL_CREWMATE', payload: {shipIndex: 1, crewIndex: 0}})
	assert.equal(next.caravan.gold, 123)
	assert.equal(next.caravan.fleet[1].hp, 7)
	assert.equal(next.caravan.fleet[1].crew[0].hp, 8)
	assert.equal(shop.caravan.gold, 200)
	assert.equal(shop.caravan.fleet[0].crew[0].hp, 4)
	assert.throws(() => reducer(next, {type: 'HEAL_CREWMATE', payload: {shipIndex: 0, crewIndex: 1}}), /active crewmate/)
})

test('invalid actions and insufficient supplies are rejected without mutation', () => {
	const initial = createFixture()
	for (const fuel of [0, 7]) {
		assert.throws(() => reducer(initial, {type: 'SET_FUEL', payload: fuel}), /valid fuel/)
	}
	initial.caravan.fuel = 0
	assert.throws(() => reducer(initial, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}}), /Not enough fuel/)
	assert.equal(initial.caravan.days, 0)

	const shop = reducer(createFixture(), {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 0}})
	shop.caravan.gold = 0
	shop.caravan.food = 29
	const trade = (buying) => reducer(shop, {
		type: 'TRADE_SUPPLIES', payload: {resource: 'food', buying},
	})
	assert.throws(() => trade(true), /Not enough gold/)
	assert.throws(() => trade(false), /Not enough supplies/)
	assert.equal(shop.caravan.gold, 0)
	assert.equal(shop.caravan.food, 29)
})
