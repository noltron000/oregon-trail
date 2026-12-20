import assert from 'node:assert/strict'
import {test} from 'node:test'
import config from '../game/gameConfig.json' with {type: 'json'}
import items from '../game/items.json' with {type: 'json'}
import Game from '../game/Game.mjs'
import Skyship from '../game/Skyship.mjs'
import gameReducer from '../reducers/gameReducer.mjs'

const initialState = () => gameReducer(undefined, {type: '@@test/init'})
const Salvation = initialState()
const setSail = (ship) => {
	const skyship = new Skyship(ship)
	skyship.setSail()
	const game = new Game(skyship, {
		duration: ship.duration,
		odometer: ship.odometer,
		status: null,
	})
	game.duration += 1
	game.odometer = Math.min(config.finalMile, game.odometer + skyship.speed)
	return game.serialize()
}
const objective = (ship) =>
	new Game(new Skyship(ship), {
		duration: ship.duration,
		odometer: ship.odometer,
		status: null,
	}).finishGame().status
const getDepartureError = (ship) => new Skyship(ship).departureError
const action = (type, payload) => (payload === undefined ? {type} : {type, payload})
const attackChoice = (choice, roll) =>
	action('RESOLVE_ENCOUNTER', {choice, roll})

const advance = (state, chance = config.eventRate, selection = 0) =>
	gameReducer(state, action('ADVANCE_DAY', {chance, selection, variation: 0.5}))

test('unhandled actions preserve the current state reference', () => {
	const state = initialState()
	assert.equal(gameReducer(state, action('UNHANDLED')), state)
})

test('Salvation advances one day using crew provisions and reactor fuel without mutation', () => {
	const ship = Object.freeze({...Salvation})
	const next = setSail(ship)
	assert.equal(ship.crew, 8)
	assert.equal(ship.food, 30)
	assert.equal(ship.fuel, 13)
	assert.equal(ship.odometer, 0)
	assert.equal(ship.weight, 18399)
	assert.equal(next.duration, 1)
	assert.equal(next.food, 22)
	assert.equal(next.fuel, 11)
	assert.equal(next.speed, 143)
	assert.equal(next.odometer, 143)
	assert.equal(next.weight, 18079)

	const fullPower = setSail({...ship, reactor: 6})
	assert.equal(fullPower.speed, 430)
	assert.equal(fullPower.odometer, 430)
	assert.equal(fullPower.fuel, 7)
	assert.equal(fullPower.weight, 17679)
})

test('invalid reactor settings, insufficient supplies, and excessive cargo prevent departure', () => {
	const cases = [
		...[-1, 0, 1.5, 7, '3', NaN].map((reactor) => ({...Salvation, reactor})),
		{...Salvation, fuel: 1},
		{...Salvation, food: 7},
		{...Salvation, crew: 0},
		{...Salvation, plating: 0},
		{...Salvation, maxWeight: Salvation.weight - 1},
	]
	for (const ship of cases) {
		assert.ok(getDepartureError(ship))
		assert.throws(() => setSail(ship), RangeError)
	}
	assert.equal(getDepartureError({...Salvation, maxWeight: Salvation.weight}), null)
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
	const starting = initialState()
	const state = Object.freeze({
		...starting,
		gold: 100,
		weight: starting.weight + (100 - starting.gold) * items.gold.weight,
	})
	const boughtFood = gameReducer(state, action('BUY_SUPPLIES', 'food'))
	assert.equal(boughtFood.food, 50)
	assert.equal(boughtFood.gold, 98)
	assert.equal(
		boughtFood.weight,
		state.weight + 20 * items.food.weight - items.food.basePrice * items.gold.weight,
	)
	const soldFood = gameReducer(state, action('SELL_SUPPLIES', 'food'))
	assert.equal(soldFood.food, 0)
	assert.equal(soldFood.gold, 101)
	assert.equal(
		soldFood.weight,
		state.weight -
			30 * items.food.weight +
			Math.round(items.food.basePrice * items.food.sellRate) * items.gold.weight,
	)

	for (const [resource, item] of Object.entries(items).filter(([, item]) => item.buyAmount && item.sellAmount)) {
		const sellPrice = Math.round(item.basePrice * item.sellRate)
		assert.ok(item.basePrice > sellPrice)
		const bought = gameReducer(state, action('BUY_SUPPLIES', resource))
		assert.equal(bought[resource], state[resource] + item.buyAmount)
		assert.equal(bought.gold, state.gold - item.basePrice)
		const sold = gameReducer(bought, action('SELL_SUPPLIES', resource))
		assert.equal(sold[resource], bought[resource] - item.sellAmount)
		assert.equal(sold.gold, bought.gold + sellPrice)
	}
	assert.equal(state.food, 30)
	assert.equal(state.gold, 100)
})

test('random encounters change supplies or open a combat choice', () => {
	const state = initialState()
	const noEncounter = advance(state)
	assert.equal(noEncounter.encounter, null)
	assert.equal(noEncounter.modalVisible, false)

	const provisions = advance(state, 0, 5 / 14)
	assert.equal(provisions.food, setSail(state).food + 5)
	assert.equal(provisions.modalVisible, false)
	assert.match(provisions.message, /floating garden/)
	assert.equal(provisions.log.at(-1).text, provisions.message)

	const invalidStatChange = advance({...state, gold: 0}, 0, 3 / 14)
	assert.equal(invalidStatChange.gold, 0)
	assert.match(invalidStatChange.message, /0$/)

	const shop = advance(state, 0, 9.5 / 14)
	assert.equal(shop.encounter.type, 'SHOP')
	assert.equal(shop.modalVisible, true)
	assert.equal(gameReducer(shop, action('HIDE_MODAL')).encounter, null)
	const hired = gameReducer(shop, action('HIRE_CREW'))
	assert.equal(hired.crew, shop.crew + 1)
	assert.equal(hired.gold, shop.gold - 2)
	assert.equal(hired.weight, shop.weight + items.crew.weight - 2 * items.gold.weight)
	assert.equal(hired.log.at(-1).text, hired.message)
	assert.equal(gameReducer({...shop, gold: 0}, action('HIRE_CREW')).crew, shop.crew)
	assert.equal(gameReducer({...shop, maxWeight: shop.weight}, action('HIRE_CREW')).crew, shop.crew)
	assert.equal(gameReducer(state, action('HIRE_CREW')).crew, state.crew)
	const overloaded = gameReducer({...shop, maxWeight: shop.weight - 1}, action('HIDE_MODAL'))
	assert.equal(overloaded.modalVisible, true)
	assert.match(overloaded.message, /over capacity/)

	const pirates = advance(state, 0, 0.99)
	assert.equal(pirates.encounter.type, 'ATTACK')
	assert.equal(pirates.encounter.firepower, config.enemyFirepowerAvg)
	assert.equal(pirates.encounter.gold, config.enemyGoldAvg)
	assert.equal(pirates.modalVisible, true)
	assert.equal(pirates.crew, state.crew)
	assert.equal(advance(pirates), pirates)
	assert.equal(gameReducer(pirates, action('HIDE_MODAL')), pirates)

	const victory = gameReducer(pirates, attackChoice('fight', 0))
	assert.equal(victory.crew, state.crew)
	assert.equal(victory.gold, state.gold + pirates.encounter.gold)
	assert.equal(victory.modalVisible, false)

	const escape = gameReducer(pirates, attackChoice('runaway', 1))
	assert.equal(escape.crew, pirates.crew - 5)
	assert.equal(escape.gold, state.gold)
	assert.equal(escape.weight, pirates.weight - 5 * items.crew.weight)
	assert.equal(escape.encounter, null)

	const fatalEscape = gameReducer(
		{...pirates, crew: 1},
		attackChoice('runaway', 1),
	)
	assert.equal(fatalEscape.crew, 0)
	assert.equal(fatalEscape.status, false)
	assert.equal(fatalEscape.modalVisible, false)
})

test('rejected trades and reactor changes report errors without spending resources', () => {
	const state = initialState()
	for (const resource of ['__proto__', null]) {
		const next = gameReducer(state, action('BUY_SUPPLIES', resource))
		assert.equal(next.gold, state.gold)
		assert.ok(next.message)
	}
	const poor = gameReducer({...state, gold: 0}, action('BUY_SUPPLIES', 'food'))
	assert.equal(poor.food, 30)
	assert.equal(poor.gold, 0)
	assert.match(poor.message, /Not enough gold/)
	const short = gameReducer({...state, food: 29}, action('SELL_SUPPLIES', 'food'))
	assert.equal(short.food, 29)
	assert.equal(short.gold, state.gold)
	assert.match(short.message, /Not enough food/)
	const invalidReactor = gameReducer(state, action('SET_REACTOR', 7))
	assert.equal(invalidReactor.reactor, 2)
	assert.ok(invalidReactor.message)
})

test('the turn and modal flow advances the ship simulation', () => {
	let state = gameReducer(initialState(), action('SET_REACTOR', 6))
	state = advance(state)
	assert.equal(state.duration, 1)
	assert.equal(state.odometer, 430)
	assert.equal(state.food, 22)
	assert.equal(state.fuel, 7)
	assert.equal(state.status, null)
	assert.equal(state.modalVisible, false)
	state = advance(state)
	assert.equal(state.duration, 2)
	assert.equal(state.odometer, 860)
	assert.equal(state.food, 14)
	assert.equal(state.fuel, 1)

	const stranded = {...initialState(), fuel: 1}
	const blocked = advance(stranded)
	assert.equal(blocked.duration, 0)
	assert.equal(blocked.fuel, 1)
	assert.equal(blocked.status, null)
	assert.match(blocked.message, /fuel/)

	const starving = advance({...initialState(), food: 7})
	assert.equal(starving.duration, 0)
	assert.equal(starving.status, false)
	assert.match(starving.message, /food/)

	const strandedAfterSailing = advance({...initialState(), food: 15})
	assert.equal(strandedAfterSailing.food, 7)
	assert.equal(strandedAfterSailing.status, false)
	assert.match(strandedAfterSailing.message, /not enough food/)
	const dock = advance({...initialState(), food: 15}, 0, 9.5 / 14)
	const resupplied = gameReducer(dock, action('BUY_SUPPLIES', 'food'))
	assert.equal(gameReducer(resupplied, action('HIDE_MODAL')).status, null)
	assert.equal(gameReducer(dock, action('HIDE_MODAL')).status, false)
})

test('terminal turns close the dock, stop progression, and support a fresh expedition', () => {
	for (const fuel of [40, 2]) {
		const state = advance({...initialState(), odometer: config.finalMile - 1, fuel})
		assert.equal(state.status, fuel === 40)
		assert.equal(state.modalVisible, false)
		assert.ok(state.message)
		const stopped = advance(state)
		assert.equal(stopped.odometer, state.odometer)
		assert.equal(stopped.duration, state.duration)
		assert.equal(gameReducer(state, action('SET_REACTOR', 1)), state)
		assert.equal(gameReducer(state, action('BUY_SUPPLIES', 'food')), state)
		assert.deepEqual(gameReducer(state, action('RESET_GAME')), initialState())
	}
})

test('a route without a dock can lose despite positive random fuel finds', () => {
	let state = initialState()
	while (state.status === null) {
		state = advance(state, 0, 7 / 14)
	}
	assert.equal(state.status, false)
	assert.ok(state.odometer < config.finalMile)
})

test('a random dock encounter can resupply a run to the 1000-mile goal', () => {
	for (const [reactor, turns] of [[2, 7], [1, 14]]) {
		let state = gameReducer(initialState(), action('SET_REACTOR', reactor))
		let dockVisits = 0
		for (let turn = 0; state.status === null && turn < turns; turn += 1) {
			state = advance(state, 0, turn === 0 ? 9.5 / 14 : 7 / 14)
			if (state.encounter?.type === 'SHOP') {
				dockVisits += 1
				if (reactor === 1) {
					state = gameReducer(state, action('SELL_SUPPLIES', 'cannons'))
				}
				const remainingTurns = Math.ceil(
					(config.finalMile - state.odometer) / state.speed,
				)
				const foodPerTurn =
					state.crew * state.eatRate / items.food.weight
				while (state.food <= foodPerTurn * remainingTurns) {
					state = gameReducer(state, action('BUY_SUPPLIES', 'food'))
				}
				while (state.fuel <= state.reactor * remainingTurns) {
					state = gameReducer(state, action('BUY_SUPPLIES', 'fuel'))
				}
			}
			if (state.modalVisible) {
				state = gameReducer(state, action('HIDE_MODAL'))
			}
		}
		assert.equal(dockVisits, 1)
		assert.equal(state.status, true)
		assert.equal(state.duration, turns)
		assert.equal(state.odometer, config.finalMile)
	}
})
