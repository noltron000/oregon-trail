import assert from 'node:assert/strict'
import {test} from 'node:test'
import Salvation from '../game/initialize.mjs'
import config, {market} from '../game/configuration.mjs'
import {getDepartureError, setSail} from '../game/galleon.mjs'
import objective from '../game/game.mjs'
import gameReducer from '../reducers/gameReducer.mjs'
import {
	buyFood,
	sellFood,
	buySupplies,
	sellSupplies,
	setOut,
	showModal,
	hideModal,
	checkGameOver,
	setReactor,
	resetGame,
	rollEncounter,
	resolveEncounter,
} from '../actions/index.mjs'

const initialState = () => gameReducer(undefined, {type: '@@test/init'})

const advance = (state) => {
	return [setOut(), showModal(), checkGameOver()].reduce(gameReducer, state)
}

test('Salvation advances one day using crew provisions and reactor fuel without mutation', () => {
	const ship = Object.freeze({...Salvation})
	const next = setSail(ship)
	assert.equal(ship.food, 90)
	assert.equal(ship.fuel, 40)
	assert.equal(ship.odometer, 0)
	assert.equal(ship.weight, 26100)
	assert.equal(next.duration, 1)
	assert.equal(next.food, 78)
	assert.equal(next.fuel, 37)
	assert.equal(next.speed, 45)
	assert.equal(next.odometer, 45)
	assert.equal(next.weight, 25620)

	const fullPower = setSail({...ship, reactor: 6})
	assert.equal(fullPower.speed, 90)
	assert.equal(fullPower.odometer, 90)
	assert.equal(fullPower.fuel, 34)
})

test('invalid reactor settings, insufficient supplies, and excessive cargo prevent departure', () => {
	const cases = [
		...[-1, 0, 1.5, 7, '3', NaN].map((reactor) => ({...Salvation, reactor})),
		{...Salvation, fuel: 2},
		{...Salvation, food: 11},
		{...Salvation, crew: 0},
		{...Salvation, plating: 0},
		{...Salvation, maxWeight: 26099},
	]
	for (const ship of cases) {
		assert.ok(getDepartureError(ship))
		assert.throws(() => setSail(ship), RangeError)
	}
	assert.equal(getDepartureError({...Salvation, maxWeight: 26100}), null)
})

test('the distance objective checks loss conditions before victory', () => {
	assert.equal(objective(Salvation), null)
	assert.equal(objective({...Salvation, odometer: config.finalMile - 1}), null)
	assert.equal(objective({...Salvation, odometer: config.finalMile}), true)
	for (const resource of ['plating', 'crew', 'food', 'fuel']) {
		assert.equal(
			objective({...Salvation, odometer: config.finalMile, [resource]: 0}),
			false,
		)
		assert.equal(objective({...Salvation, [resource]: -1}), false)
	}
})

test('the original food trades and new dock inventory update resources, gold, and cargo', () => {
	const state = Object.freeze(initialState())
	const boughtFood = gameReducer(state, buyFood())
	assert.equal(boughtFood.food, 110)
	assert.equal(boughtFood.gold, 49)
	assert.equal(boughtFood.weight, 26393)
	const soldFood = gameReducer(state, sellFood())
	assert.equal(soldFood.food, 60)
	assert.equal(soldFood.gold, 51)
	assert.equal(soldFood.weight, 25657)

	for (const resource of Object.keys(market)) {
		const item = market[resource]
		const bought = gameReducer(state, buySupplies(resource))
		assert.equal(bought[resource], state[resource] + item.buyAmount)
		assert.equal(bought.gold, state.gold - item.price)
		const sold = gameReducer(bought, sellSupplies(resource))
		assert.equal(sold[resource], bought[resource] - item.sellAmount)
		assert.equal(sold.gold, state.gold)
	}
	assert.equal(state.food, 90)
	assert.equal(state.gold, 50)
})

test('random encounters change supplies or open a combat choice', () => {
	const state = initialState()
	const noEncounter = gameReducer(state, rollEncounter(config.eventRate, 0))
	assert.equal(noEncounter.encounter, null)

	const provisions = gameReducer(state, rollEncounter(0, 5 / 14))
	assert.equal(provisions.food, state.food + 20)
	assert.match(provisions.message, /berries/)

	const invalidStatChange = gameReducer({...state, gold: 0}, rollEncounter(0, 3 / 14))
	assert.equal(invalidStatChange.gold, 0)
	assert.equal(invalidStatChange.message, state.message)

	const shop = gameReducer(state, rollEncounter(0, 9.5 / 14))
	assert.equal(shop.encounter.type, 'SHOP')
	assert.equal(shop.modalVisible, true)
	assert.equal(gameReducer(shop, hideModal()).encounter, null)

	const pirates = gameReducer(state, rollEncounter(0, 0.99, 0.5))
	assert.equal(pirates.encounter.type, 'ATTACK')
	assert.equal(pirates.encounter.firepower, config.enemyFirepowerAvg)
	assert.equal(pirates.encounter.gold, config.enemyGoldAvg)
	assert.equal(pirates.modalVisible, true)
	assert.equal(pirates.crew, state.crew)

	const victory = gameReducer(pirates, resolveEncounter('fight', 0))
	assert.equal(victory.crew, state.crew)
	assert.equal(victory.gold, state.gold + pirates.encounter.gold)
	assert.equal(victory.modalVisible, false)

	const escape = gameReducer(pirates, resolveEncounter('runaway', 1))
	assert.equal(escape.crew, state.crew - 3)
	assert.equal(escape.gold, state.gold)
	assert.equal(escape.weight, state.weight - 600)
	assert.equal(escape.encounter, null)

	const fatalEscape = gameReducer({...pirates, crew: 1}, resolveEncounter('runaway', 1))
	assert.equal(fatalEscape.crew, 0)
	assert.equal(fatalEscape.status, false)
	assert.equal(fatalEscape.modalVisible, false)
})

test('rejected trades and reactor changes report errors without spending resources', () => {
	const state = initialState()
	for (const resource of ['crew', '__proto__', null]) {
		const next = gameReducer(state, buySupplies(resource))
		assert.equal(next.gold, state.gold)
		assert.ok(next.message)
	}
	const poor = gameReducer({...state, gold: 0}, buyFood())
	assert.equal(poor.food, 90)
	assert.equal(poor.gold, 0)
	assert.match(poor.message, /Not enough gold/)
	const short = gameReducer({...state, food: 29}, sellFood())
	assert.equal(short.food, 29)
	assert.equal(short.gold, 50)
	assert.match(short.message, /Not enough food/)
	const invalidReactor = gameReducer(state, setReactor(7))
	assert.equal(invalidReactor.reactor, 3)
	assert.ok(invalidReactor.message)
})

test('the existing Redux turn and modal flow now drives the ship simulation', () => {
	let state = gameReducer(initialState(), setReactor(6))
	state = advance(state)
	assert.equal(state.duration, 1)
	assert.equal(state.odometer, 90)
	assert.equal(state.food, 78)
	assert.equal(state.fuel, 34)
	assert.equal(state.status, null)
	assert.equal(state.modalVisible, true)
	state = gameReducer(state, hideModal())
	assert.equal(state.modalVisible, false)
	state = advance(state)
	assert.equal(state.duration, 2)
	assert.equal(state.odometer, 180)

	const stranded = {...initialState(), fuel: 2}
	const blocked = gameReducer(stranded, setOut())
	assert.equal(blocked.duration, 0)
	assert.equal(blocked.fuel, 2)
	assert.match(blocked.message, /fuel/)
})

test('terminal turns close the dock, stop progression, and support a fresh expedition', () => {
	for (const fuel of [40, 3]) {
		const state = advance({...initialState(), odometer: config.finalMile - 1, fuel})
		assert.equal(state.status, fuel === 40)
		assert.equal(state.modalVisible, false)
		assert.ok(state.message)
		const stopped = gameReducer(state, setOut())
		assert.equal(stopped.odometer, state.odometer)
		assert.equal(stopped.duration, state.duration)
		assert.equal(gameReducer(state, showModal()).modalVisible, false)
		assert.deepEqual(gameReducer(state, resetGame()), initialState())
	}
})

test('the starting expedition can reach the goal through the integrated supply dock', () => {
	let state = gameReducer(initialState(), setReactor(6))
	state = gameReducer(state, sellSupplies('cannons'))
	state = gameReducer(state, sellSupplies('cannons'))
	while (state.status === null && state.duration < 200) {
		if (state.food <= state.crew) {
			state = gameReducer(state, buyFood())
		}
		if (state.fuel <= state.reactor) {
			state = gameReducer(state, buySupplies('fuel'))
		}
		assert.equal(state.message, '')
		state = advance(state)
		state = gameReducer(state, hideModal())
	}
	assert.equal(state.status, true)
	assert.equal(state.duration, 112)
	assert.equal(state.odometer, 10080)
	assert.equal(state.food, 6)
	assert.equal(state.fuel, 8)
	assert.equal(state.gold, 23)
	assert.equal(state.cannons, 1)
})
