import assert from 'node:assert/strict'
import {test} from 'node:test'
import Caravan from '../classes/Caravan.mjs'
import Crewmate from '../classes/Crewmate.mjs'
import Game from '../classes/Game.mjs'
import Skyship from '../classes/Skyship.mjs'
import config from '../data/gameConfig.json' with {type: 'json'}
import ships from '../data/ships.json' with {type: 'json'}
import {confirmAction, getCombatReport, getVoyageEstimates, shipSaleConfirmation} from '../components/gameUi.mjs'
import reducer, {createInitialState} from '../reducers/gameReducer.mjs'

const createFixture = () => new Game(new Caravan({
	fleet: [new Skyship({
		name: 'Salvation', baseSpeed: 100, turboSpeed: 50, maxTurbo: 6, maxHp: 20,
		crew: Array.from({length: 8}, () => new Crewmate()),
	})],
	food: 2000, fuel: 40, gold: 7,
}))

test('voyage estimates use current speed and supplies and handle unavailable travel', () => {
	const game = createFixture()
	assert.deepEqual(getVoyageEstimates(game, game.caravan.calculateFleetSpeedOptions()), {
		speed: 150, foodPerDay: 24, daysToDestination: 7, foodDays: 83, fuelDays: 20,
	})
	game.caravan.fleet = []
	game.fuelUse = 0
	assert.deepEqual(getVoyageEstimates(game, game.caravan.calculateFleetSpeedOptions()), {
		speed: undefined, foodPerDay: 0, daysToDestination: null, foodDays: null, fuelDays: null,
	})
})

test('combat summaries report hull, crew, and ship losses', () => {
	const before = createFixture()
	const after = createFixture()
	for (const game of [before, after]) {
		game.caravan.fleet.push(new Skyship({maxHp: 10, crew: [new Crewmate()]}))
	}
	after.caravan.fleet[0].hp = 16
	after.caravan.fleet[0].crew[0].hp = 0
	after.caravan.fleet[1].hp = 0
	after.caravan.fleet[1].crew[0].hp = 0
	assert.deepEqual(getCombatReport(before, after), {hullDamage: 14, crewLost: 2, shipsLost: 1})
})

test('confirmations execute irreversible actions only when accepted', () => {
	const initial = createFixture()
	let next = initial
	const action = () => {next = reducer(initial, {type: 'ABANDON_CREW', payload: {shipIndex: 0, crewIndex: 0}})}
	const prompt = 'Abandon this crewmate?'
	confirmAction(prompt, action, (message) => {assert.equal(message, prompt); return false})
	assert.equal(next, initial)
	confirmAction(prompt, action, () => true)
	assert.equal(next.caravan.fleet[0].crew[0].abandoned, true)
	assert.equal(initial.caravan.fleet[0].crew[0].abandoned, false)
	assert.throws(() => initial.caravan.fleet[0].abandonCrewmate(new Crewmate()), /active crewmate/)
	initial.caravan.fleet[0].abandonCrewmate(initial.caravan.fleet[0].crew[0])
	assert.equal(initial.caravan.fleet[0].crew[0].abandoned, true)
})

test('starting fleets use the budget and provide crew and fuel', (context) => {
	const random = context.mock.method(Math, 'random', () => 0)
	const presets = Object.values(ships).flat().map((preset) => new Skyship(preset))
	for (const value of [0, 0.125, 0.999]) {
		random.mock.mockImplementation(() => value)
		const game = createInitialState()
		const fleet = game.caravan.fleet
		const cost = fleet.reduce((total, ship) => {
			const preset = presets.find(({name}) => (name === ship.name))
			assert.ok(preset)
			assert.deepEqual([ship.maxHp, ship.cannons, ship.maxCannons, ship.maxCrew],
				[preset.maxHp, preset.cannons, preset.maxCannons, preset.maxCrew])
			return total + Math.round(preset.calculateValue())
		}, 0)
		assert.ok(cost <= 500 && presets.every((ship) => (Math.round(ship.calculateValue()) > 500 - cost)))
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
	const caravan = Caravan.generateNewCaravan(61)
	assert.ok(caravan instanceof Caravan)
	assert.ok(caravan.fleet[0] instanceof Skyship && caravan.fleet[0].name === 'Schooner')
	assert.equal(caravan.fleet.length, 1)
	assert.equal(caravan.activePartyMembers.length, 4)
	assert.throws(() => Caravan.generateNewCaravan(60), /cannot afford.*ship/)
	for (const budget of [-1, NaN, Infinity]) {
		assert.throws(() => Caravan.generateNewCaravan(budget), /nonnegative finite/)
	}
	context.mock.method(Skyship.prototype, 'calculateValue', () => 0)
	assert.throws(() => Caravan.generateNewCaravan(65), /round to more than zero/)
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

test('turbo levels cost one fuel each beyond the base level', () => {
	const options = {maxHp: 10, baseSpeed: 100, turboSpeed: 50, priceModifier: 0}
	const base = new Skyship({...options, maxTurbo: 0})
	const boosted = new Skyship({...options, maxTurbo: 1})
	assert.equal(base.calculateSpeed(1), 100)
	assert.throws(() => base.calculateSpeed(2), /maxTurbo/)
	assert.equal(boosted.calculateSpeed(2), 150)
	assert.equal(boosted.calculateFuel(150), 2)
	assert.throws(() => boosted.calculateSpeed(3), /maxTurbo/)
	assert.throws(() => boosted.calculateFuel(200), /maxTurbo/)
	assert.deepEqual(new Caravan({fleet: [base]}).calculateFleetSpeedOptions(), {1: 100})
	assert.deepEqual(new Caravan({fleet: [boosted]}).calculateFleetSpeedOptions(), {1: 100, 2: 150})
	assert.ok(boosted.calculateValue() > base.calculateValue())
	assert.ok(new Skyship({...options, maxTurbo: 2}).calculateValue() > boosted.calculateValue())
	assert.ok(new Skyship({...options, turboSpeed: 5, maxTurbo: 1}).calculateValue() < boosted.calculateValue())
	assert.ok(Math.abs(new Skyship({...options, maxTurbo: 1, maxCrew: 24}).calculateValue() / boosted.calculateValue() - Math.sqrt(2)) < 1e-12)
	assert.ok(Math.abs(new Skyship({...options, maxTurbo: 1, maxCrew: 6}).calculateValue() / boosted.calculateValue() - Math.sqrt(0.5)) < 1e-12)
	assert.ok(new Skyship({...options, maxTurbo: 1, maxCrew: 1}).calculateValue() > 0)
	assert.equal(new Skyship({...options, maxTurbo: 1, hp: 5}).calculateValue(), boosted.calculateValue() / 2)
})

test('ship price modifier affects value and survives copying', () => {
	const options = {maxHp: 10, baseSpeed: 100}
	const ship = new Skyship({...options, priceModifier: 1.5})
	const unmodified = new Skyship({...options, priceModifier: 0}).calculateValue()
	assert.ok(Math.abs(ship.calculateValue() - 25 * Math.sqrt((unmodified / 25) ** 2 + 1.5)) < 1e-10)
	assert.equal(ship.copy().priceModifier, 1.5)
	assert.equal(new Skyship({...options, hp: 0, priceModifier: 0}).calculateValue(), 0)
})

test('attack encounters use both combat classes without mutating the previous state', (context) => {
	context.mock.method(Math, 'random', () => 0.5)
	const encounter = reducer(createFixture(), {type: 'ADVANCE_DAY', payload: {chance: 0, shopChance: 0}})
	assert.equal(encounter.encounter.type, 'ATTACK')
	const cost = encounter.encounter.enemy.fleet.reduce((total, ship) => total + Math.round(ship.calculateValue()), 0)
	assert.ok(cost <= config.enemy.fleetBudget && Object.values(ships).flat()
		.every((preset) => Math.round(new Skyship(preset).calculateValue()) > config.enemy.fleetBudget - cost))
	encounter.encounter.enemy = new Caravan({fleet: Array.from({length: 2}, () => new Skyship({
		maxHp: 10, cannons: 1, crew: Array.from({length: 3}, () => new Crewmate()),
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
	const departed = reducer(sold, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}})
	assert.equal(departed.encounter, null)
	assert.equal(departed.caravan.days, sold.caravan.days + 1)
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
		maxHp: 10, hp: 2, crew: [new Crewmate({maxHp: 10, hp: 3})],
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
	assert.equal(next.caravan.fleet[0].crew[1].sold, true)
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

test('crew and cannons can move between ships without mutating earlier states', () => {
	const initial = createFixture()
	initial.caravan.fleet.push(new Skyship({name: 'Skiff', maxHp: 10, maxCrew: 2, maxCannons: 3, cannons: 1, crew: [new Crewmate()]}))
	const move = (state, type, shipIndex, targetShipIndex, crewIndex = 0) => reducer(state, {
		type, payload: {shipIndex, targetShipIndex, crewIndex},
	})
	const crewMoved = move(initial, 'MOVE_CREW', 0, 1)
	const cannonMoved = move(crewMoved, 'MOVE_CANNON', 0, 1)
	assert.deepEqual(cannonMoved.caravan.fleet.map((ship) => ship.activeCrew.length), [7, 2])
	assert.deepEqual(cannonMoved.caravan.fleet.map((ship) => ship.cannons), [1, 2])
	assert.deepEqual(initial.caravan.fleet.map((ship) => ship.activeCrew.length), [8, 1])
	assert.throws(() => move(cannonMoved, 'MOVE_CREW', 0, 1), /crew capacity/)
	assert.throws(() => move(cannonMoved, 'MOVE_CANNON', 0, 0), /different destination/)
	assert.throws(() => move(cannonMoved, 'MOVE_CREW', 0, 1, 99), /active crewmate/)
	assert.throws(() => move(move(cannonMoved, 'MOVE_CANNON', 0, 1), 'MOVE_CANNON', 0, 1), /cannons|capacity/)
	initial.encounter = {type: 'ATTACK', enemy: new Caravan()}
	assert.throws(() => move(initial, 'MOVE_CREW', 0, 1), /during an attack/)
})

test('empty ships block departure and can be abandoned after moving or abandoning crew', () => {
	const initial = createFixture()
	initial.caravan.fleet.push(new Skyship({maxHp: 10, crew: [new Crewmate()]}))
	const evacuated = reducer(initial, {type: 'ABANDON_SHIP', payload: {shipIndex: 1}})
	assert.equal(evacuated.caravan.fleet[1].abandoned, true)
	assert.equal(evacuated.caravan.fleet[1].activeCrew.length, 0)
	assert.equal(evacuated.caravan.fleet[0].activeCrew.length, 9)
	assert.deepEqual(evacuated.caravan.fleet.map((ship) => ship.cannons), [4, 0])
	const empty = reducer(initial, {type: 'ABANDON_CREW', payload: {shipIndex: 1, crewIndex: 0}})
	assert.match(empty.findDepartureError(), /ships without active crew/)
	assert.throws(() => empty.advanceDay(1, 1), /ships without active crew/)
	const next = reducer(empty, {type: 'ABANDON_SHIP', payload: {shipIndex: 1}})
	assert.equal(next.caravan.fleet[1].abandoned, true)
	assert.equal(next.caravan.fleet[1].destroyed, false)
	assert.equal(next.caravan.activeShips.length, 1)
	assert.equal(next.findDepartureError(), null)
	assert.equal(initial.caravan.fleet[1].active, true)
	assert.equal(empty.caravan.fleet[1].destroyed, false)
	assert.equal(reducer(next, {type: 'SET_FUEL', payload: 2}).caravan.fleet[1].abandoned, true)
})

test('abandoning a ship leaves behind excess crew and cannons without abandoning the last crewmate', () => {
	const source = new Skyship({maxHp: 10, cannons: 4, crew: [
		new Crewmate({name: 'Low', hp: 5}),
		new Crewmate({name: 'High', hp: 10}),
		new Crewmate({name: 'Middle', hp: 8}),
	]})
	const target = new Skyship({maxHp: 10, maxCrew: 2, maxCannons: 3, cannons: 1, crew: [new Crewmate()]})
	const game = new Game(new Caravan({fleet: [source, target]}))
	const next = reducer(game, {type: 'ABANDON_SHIP', payload: {shipIndex: 0}})
	assert.equal(next.caravan.fleet[0].abandoned, true)
	assert.deepEqual(next.caravan.fleet[0].crew.map((crew) => crew.abandoned), [true, true])
	assert.equal(next.caravan.fleet[1].activeCrew[1].name, 'High')
	assert.deepEqual(next.caravan.fleet.map((ship) => ship.cannons), [2, 3])
	assert.equal(source.activeCrew.length, 3)
	assert.equal(source.cannons, 4)

	const isolated = new Caravan({fleet: [source, new Skyship({maxHp: 10, maxCrew: 0})]})
	assert.throws(() => isolated.abandonShip(source), /last active crewmate/)
	assert.equal(source.activeCrew.length, 3)
	assert.equal(source.cannons, 4)
})

test('empty ships can be sold at a shop for their current value', () => {
	const initial = createFixture()
	initial.caravan.fleet.push(new Skyship({name: 'Skiff', maxHp: 10, baseSpeed: 100, priceModifier: 0, sellRate: 0.5}))
	const sell = (state, shipIndex) => reducer(state, {type: 'SELL_SHIP', payload: {shipIndex}})
	assert.throws(() => sell(initial, 1), /not at a shop/)
	initial.encounter = {type: 'SHOP'}
	assert.equal(initial.shop.previewShipSale(1).price, 105)
	initial.caravan.fleet[1].hp = 5
	assert.equal(initial.shop.previewShipSale(1).price, 52)
	assert.doesNotMatch(shipSaleConfirmation(initial, 1, initial.shop.previewShipSale(1)), /Crew moved:/)
	const next = sell(initial, 1)
	assert.equal(next.caravan.gold, initial.caravan.gold + 52)
	assert.equal(next.caravan.fleet[1].sold, true)
	assert.throws(() => sell(next, 0), /last active ship/)
	assert.equal(initial.caravan.fleet[1].sold, false)
	assert.equal(reducer(next, {type: 'ADVANCE_DAY', payload: {chance: 1, shopChance: 1}}).caravan.fleet[1].sold, true)
	initial.caravan.fleet.push(new Skyship({maxHp: 10, priceModifier: 0, sellRate: 0.5, cannons: 0}))
	assert.equal(initial.shop.previewShipSale(2).price, 0)
})

test('dock departure validates before leaving and protects the last crewmate', () => {
	const game = createFixture()
	game.caravan.fleet[0].crew = [new Crewmate()]
	game.encounter = {type: 'SHOP'}
	game.caravan.food = 0
	assert.throws(() => game.advanceDay(1, 1), /Not enough food/)
	assert.equal(game.encounter.type, 'SHOP')
	assert.equal(game.caravan.days, 0)
	assert.throws(() => reducer(game, {type: 'ABANDON_CREW', payload: {shipIndex: 0, crewIndex: 0}}), /last active crewmate/)
	game.caravan.food = 3
	game.advanceDay(1, 1)
	assert.equal(game.caravan.days, 1)
	assert.equal(game.encounter, null)
})

test('dock shortage considers saleable supplies and cannons before ending the expedition', () => {
	const game = createFixture()
	game.caravan.fleet[0].crew = [new Crewmate()]
	game.caravan.food = 0
	game.caravan.fuel = 1
	game.caravan.gold = 0
	game.encounter = {type: 'SHOP'}
	game.checkDockSupplies()
	assert.equal(game.status, null)
	game.caravan.fleet[0].cannons = 0
	game.checkDockSupplies()
	assert.equal(game.status, false)
	assert.equal(game.encounter, null)
})

test('ship sales retain preferred crew, reallocate cannons and pay for excess', () => {
	const source = new Skyship({name: 'Source', maxHp: 10, priceModifier: 16, sellRate: 0.5, cannons: 4, crew: [
		new Crewmate({name: 'Low', hp: 5, attack: 3}),
		new Crewmate({name: 'High', hp: 10, attack: 6}),
		new Crewmate({name: 'Middle', hp: 8, attack: 6}),
	]})
	const high = new Skyship({maxHp: 20, maxCrew: 1, maxCannons: 3, cannons: 1, crew: []})
	const low = new Skyship({maxHp: 10, maxCrew: 1, maxCannons: 1, cannons: 0, crew: [new Crewmate()]})
	const initial = new Game(new Caravan({fleet: [source, high, low], gold: 7}))
	initial.encounter = {type: 'SHOP'}
	const confirmation = shipSaleConfirmation(initial, 0, initial.shop.previewShipSale(0))
	assert.match(confirmation, /Crew moved:.*High/)
	assert.match(confirmation, /Crew sold:.*Middle.*Low/)
	assert.match(confirmation, /Cannons sold: 1/)
	const caravan = initial.caravan.copy()
	const ship = caravan.fleet[0]
	const plan = caravan.vacateShip(ship)
	assert.deepEqual(plan.remainingCrew.map((crew) => crew.name), ['Middle', 'Low'])
	assert.equal(plan.remainingCannons, 1)
	assert.equal(ship.activeCrew.length, 3)
	assert.deepEqual(caravan.vacateShip(ship, true), plan)
	assert.deepEqual(caravan.fleet.map((vessel) => vessel.cannons), [4, 1, 0])
	assert.deepEqual(caravan.vacateShip(ship, false), plan)
	assert.deepEqual(ship.activeCrew.map((crew) => crew.name), ['Low', 'Middle'])
	assert.equal(caravan.fleet[1].activeCrew[0].name, 'High')
	assert.deepEqual(caravan.fleet.map((vessel) => vessel.cannons), [1, 3, 1])
	assert.throws(() => caravan.vacateShip(source), /active ship/)
	const next = reducer(initial, {type: 'SELL_SHIP', payload: {shipIndex: 0}})
	assert.equal(next.caravan.fleet[1].activeCrew[0].name, 'High')
	assert.deepEqual(next.caravan.fleet.map((ship) => ship.cannons), [0, 3, 1])
	assert.deepEqual(next.caravan.fleet[0].crew.map((crew) => crew.sold), [true, true])
	assert.equal(next.caravan.gold, 7 + 50 + 2 + 49)
	assert.equal(initial.caravan.fleet[0].activeCrew.length, 3)
})

test('sales cannot remove the last active crewmate', () => {
	const source = new Skyship({maxHp: 10, sellRate: 0.5, crew: [new Crewmate()]})
	const lone = new Caravan({fleet: [source]})
	const remaining = lone.vacateShip(source)
	assert.equal(remaining.remainingCrew.length, 1)
	assert.equal(remaining.remainingCannons, source.cannons)
	const full = new Skyship({maxHp: 10, maxCrew: 0, crew: []})
	const game = new Game(new Caravan({fleet: [source, full]}))
	game.encounter = {type: 'SHOP'}
	assert.throws(() => game.shop.sellShip(0), /last active crewmate/)
	assert.throws(() => game.shop.tradeSupplies('crew', false, 0, 0), /last active crewmate/)
	assert.equal(source.sold, false)
	assert.equal(source.crew[0].active, true)
})

test('ship sales staff uncrewed ships before filling higher-HP ships', () => {
	const source = new Skyship({maxHp: 10, sellRate: 0.5, crew: [new Crewmate(), new Crewmate()]})
	const high = new Skyship({maxHp: 20, maxCrew: 3, crew: [new Crewmate()]})
	const uncrewed = new Skyship({maxHp: 5, maxCrew: 1, crew: []})
	const game = new Game(new Caravan({fleet: [source, high, uncrewed]}))
	game.encounter = {type: 'SHOP'}
	const caravan = game.caravan.copy()
	caravan.vacateShip(caravan.fleet[0], false)
	assert.equal(caravan.fleet[0].activeCrew.length, 0)
	assert.equal(caravan.fleet[0].cannons, 0)
	game.shop.sellShip(0)
	assert.deepEqual([high.activeCrew.length, uncrewed.activeCrew.length], [2, 1])
})

test('invalid actions and insufficient supplies are rejected without mutation', () => {
	const initial = createFixture()
	for (const fuel of [0, 8]) {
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
