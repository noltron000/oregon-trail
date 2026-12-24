import assert from 'node:assert/strict'
import {test} from 'node:test'
import Crewmate from '../classes/Crewmate.mjs'
import Skyship from '../classes/Skyship.mjs'
import reducer, {createInitialState} from '../reducers/gameReducer.mjs'

test('travel uses caravan supplies and preserves the previous state', () => {
	const initial = createInitialState()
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
	const encounter = reducer(createInitialState(), {type: 'ADVANCE_DAY', payload: {chance: 0, shopChance: 0}})
	assert.equal(encounter.encounter.type, 'ATTACK')
	assert.match(encounter.findDepartureError(), /encounter/i)

	const next = reducer(encounter, {type: 'RESOLVE_ENCOUNTER'})
	assert.equal(next.encounter, null)
	assert.equal(next.status, null)
	assert.equal(next.caravan.fleet[0].hp, 18)
	next.caravan.party[0].hp = 0
	assert.equal(next.caravan.calculateFoodConsumption(), 21)
	assert.equal(encounter.caravan.fleet[0].hp, 20)
	assert.equal(encounter.encounter.enemy.activePartyMembers.length, 3)
})

test('a destroyed player ship ends the expedition', (context) => {
	context.mock.method(Math, 'random', () => 0.5)
	const encounter = reducer(createInitialState(), {type: 'ADVANCE_DAY', payload: {chance: 0, shopChance: 1}})
	encounter.encounter.enemy.fleet[0].cannons = 20

	const next = reducer(encounter, {type: 'RESOLVE_ENCOUNTER'})
	assert.equal(next.status, false)
	assert.equal(next.caravan.activeShips.length, 0)
	assert.equal(next.caravan.activePartyMembers.length, 0)
	assert.equal(encounter.caravan.activeShips.length, 1)
})

test('voyages can reach the destination or run out of supplies and restart', () => {
	let game = createInitialState()
	while (game.status === null) {
		game = reducer(game, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}})
	}
	assert.equal(game.status, true)
	assert.ok(game.caravan.distance >= 1000)

	const reset = reducer(game, {type: 'RESET_GAME'})
	assert.equal(reset.status, null)
	assert.equal(reset.caravan.days, 0)
	reset.caravan.fuel = 1
	const selected = reducer(reset, {type: 'SET_FUEL', payload: 1})
	const depleted = reducer(selected, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}})
	assert.equal(depleted.status, false)
	assert.equal(reset.caravan.fuel, 1)
})

test('a shop trades supplies and preserves previous caravan states', () => {
	const shop = reducer(createInitialState(), {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 0}})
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
	assert.throws(() => trade(createInitialState(), 'food', true), /not at a shop/)
})

test('shop actions target the selected ship and active crewmate', () => {
	const shop = reducer(createInitialState(), {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 0}})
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
	const initial = createInitialState()
	for (const fuel of [0, 7]) {
		assert.throws(() => reducer(initial, {type: 'SET_FUEL', payload: fuel}), /valid fuel/)
	}
	initial.caravan.fuel = 0
	assert.throws(() => reducer(initial, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}}), /Not enough fuel/)
	assert.equal(initial.caravan.days, 0)

	const shop = reducer(createInitialState(), {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 0}})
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
