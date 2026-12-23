import assert from 'node:assert/strict'
import {test} from 'node:test'
import config from '../game/gameConfig.json' with {type: 'json'}
import items from '../game/items.json' with {type: 'json'}
import Game from '../game/Game.mjs'
import Skyship from '../game/Skyship.mjs'
import reduceGame from '../reducers/gameReducer.mjs'

const gameReducer = (state, action) => {
	const game = state === undefined ? undefined : new Game(new Skyship(state.skyship), state)
	const next = reduceGame(game, action)
	return next === game ? state : next.serialize()
}
const initialState = () => gameReducer(undefined, {type: '@@test/init'})
const Salvation = initialState()
const withSupplies = (state, supplies) => ({...state, skyship: {...state.skyship, ...supplies}})
const setSail = (ship) => {
	const game = new Game(new Skyship(ship.skyship), ship)
	const departureError = game.findDepartureError()
	if (departureError) throw new RangeError(departureError)
	game.advanceDay({chance: config.eventRate})
	return game.serialize()
}
const objective = (ship) => {
	const game = new Game(new Skyship(ship.skyship), ship)
	game.finishGame()
	return game.status
}
const getDepartureError = (ship) => new Game(new Skyship(ship.skyship)).findDepartureError()
const action = (type, payload) => (payload === undefined ? {type} : {type, payload})
const attackChoice = (choice, roll) =>
	action('RESOLVE_ENCOUNTER', {choice, roll})

const advance = (state, chance = config.eventRate, selection = 0) =>
	gameReducer(state, action('ADVANCE_DAY', {chance, selection, variation: 0.5}))

test('unhandled actions preserve the current state reference', () => {
	const state = initialState()
	assert.equal(gameReducer(state, action('UNHANDLED')), state)
})

test('game state derives departure errors without serializing them or mutating previous state', () => {
	const game = reduceGame(undefined, action('@@test/init'))
	const next = reduceGame(game, action('ADVANCE_DAY', {chance: config.eventRate}))
	assert.equal(game.skyship.fuel, 40)
	assert.equal(next.skyship.fuel, 38)
	assert.notEqual(next, game)
	assert.equal(next.findDepartureError(), null)
	assert.equal(Object.hasOwn(next.serialize(), 'departureError'), false)
	assert.equal(Object.hasOwn(next.serialize(), 'modalVisible'), false)
	assert.deepEqual(next.serialize().skyship, next.skyship.serialize())
	assert.equal(reduceGame(next, action('UNHANDLED')), next)
	const lowFuel = new Game(new Skyship({...game.skyship.serialize(), fuel: 2}), game)
	const highReactor = reduceGame(lowFuel, action('SET_REACTOR', 3))
	assert.equal(lowFuel.findDepartureError(), null)
	assert.match(highReactor.findDepartureError(), /fuel/)
	assert.equal(Object.hasOwn(highReactor.serialize(), 'departureError'), false)
})

test('Salvation advances one day using crew provisions and reactor fuel without mutation', () => {
	const ship = Object.freeze({...Salvation})
	const next = setSail(ship)
	assert.equal(ship.skyship.crew, 8)
	assert.equal(ship.skyship.food, 2000)
	assert.equal(ship.skyship.fuel, 40)
	assert.equal(ship.odometer, 0)
	assert.equal(ship.skyship.weight, 22649)
	assert.equal(next.duration, 1)
	assert.equal(next.skyship.food, 1880)
	assert.equal(next.skyship.fuel, 38)
	assert.equal(next.skyship.speed, 143)
	assert.equal(next.odometer, 143)
	assert.equal(next.skyship.weight, 22329)

	const fullPower = setSail(withSupplies(ship, {reactor: 6}))
	assert.equal(fullPower.skyship.speed, 430)
	assert.equal(fullPower.odometer, 430)
	assert.equal(fullPower.skyship.fuel, 34)
	assert.equal(fullPower.skyship.weight, 21929)
})

test('invalid reactor settings, insufficient supplies, and excessive cargo prevent departure', () => {
	const cases = [
		...[-1, 0, 1.5, 7, '3', NaN].map((reactor) => withSupplies(Salvation, {reactor})),
		...[{fuel: 1}, {food: 7}, {crew: 0}, {plating: 0}, {maxWeight: Salvation.skyship.weight - 1}]
			.map((supplies) => withSupplies(Salvation, supplies)),
	]
	for (const ship of cases) {
		assert.ok(getDepartureError(ship))
		assert.throws(() => setSail(ship), RangeError)
	}
	assert.equal(getDepartureError(withSupplies(Salvation, {maxWeight: Salvation.skyship.weight})), null)
})

test('the distance objective checks loss conditions before victory', () => {
	assert.equal(objective(Salvation), null)
	assert.equal(objective({...Salvation, odometer: config.finalMile - 1}), null)
	assert.equal(objective({...Salvation, odometer: config.finalMile}), true)
	for (const resource of ['plating', 'crew', 'food', 'fuel']) {
		assert.equal(
			objective(withSupplies({...Salvation, odometer: config.finalMile}, {[resource]: 0})),
			false,
		)
		assert.equal(objective(withSupplies(Salvation, {[resource]: -1})), false)
	}
})

test('the original food trades and new dock inventory update resources, gold, and cargo', () => {
	const starting = initialState()
	const state = Object.freeze(withSupplies(starting, {
		gold: 100,
		weight: starting.skyship.weight + (100 - starting.skyship.gold) * items.gold.weight,
	}))
	const boughtFood = gameReducer(state, action('BUY_SUPPLIES', 'food'))
	assert.equal(boughtFood.skyship.food, 2020)
	assert.equal(boughtFood.skyship.gold, 98)
	assert.equal(
		boughtFood.skyship.weight,
		state.skyship.weight + 20 * items.food.weight - items.food.basePrice * items.gold.weight,
	)
	const soldFood = gameReducer(state, action('SELL_SUPPLIES', 'food'))
	assert.equal(soldFood.skyship.food, 1970)
	assert.equal(soldFood.skyship.gold, 101)
	assert.equal(
		soldFood.skyship.weight,
		state.skyship.weight -
			30 * items.food.weight +
			Math.round(items.food.basePrice * items.food.sellRate) * items.gold.weight,
	)

	for (const [resource, item] of Object.entries(items).filter(([, item]) => item.buyAmount && item.sellAmount)) {
		const sellPrice = Math.round(item.basePrice * item.sellRate)
		assert.ok(item.basePrice > sellPrice)
		const bought = gameReducer(state, action('BUY_SUPPLIES', resource))
		assert.equal(bought.skyship[resource], state.skyship[resource] + item.buyAmount)
		assert.equal(bought.skyship.gold, state.skyship.gold - item.basePrice)
		const sold = gameReducer(bought, action('SELL_SUPPLIES', resource))
		assert.equal(sold.skyship[resource], bought.skyship[resource] - item.sellAmount)
		assert.equal(sold.skyship.gold, bought.skyship.gold + sellPrice)
	}
	assert.equal(state.skyship.food, 2000)
	assert.equal(state.skyship.gold, 100)
})

test('random encounters change supplies or open a combat choice', () => {
	const state = initialState()
	const noEncounter = advance(state)
	assert.equal(noEncounter.encounter, null)

	const provisions = advance(state, 0, 5 / 14)
	assert.equal(provisions.skyship.food, setSail(state).skyship.food + 5)
	assert.equal(provisions.encounter, null)
	assert.match(provisions.message, /floating garden/)
	assert.equal(provisions.log.at(-1).text, provisions.message)

	const invalidStatChange = advance(withSupplies(state, {gold: 0}), 0, 3 / 14)
	assert.equal(invalidStatChange.skyship.gold, 0)
	assert.match(invalidStatChange.message, /0$/)

	const shop = advance(state, 0, 9.5 / 14)
	assert.equal(shop.encounter.type, 'SHOP')
	assert.equal(gameReducer(shop, action('HIDE_MODAL')).encounter, null)
	const hired = gameReducer(shop, action('HIRE_CREW'))
	assert.deepEqual(hired.skyship, shop.skyship)
	assert.equal(hired.log.at(-1).text, hired.message)
	assert.equal(gameReducer(withSupplies(shop, {gold: 0}), action('HIRE_CREW')).skyship.crew, shop.skyship.crew)
	assert.equal(gameReducer(withSupplies(shop, {maxWeight: shop.skyship.weight}), action('HIRE_CREW')).skyship.crew, shop.skyship.crew)
	assert.equal(gameReducer(state, action('HIRE_CREW')).skyship.crew, state.skyship.crew)
	const overloaded = gameReducer(withSupplies(shop, {maxWeight: shop.skyship.weight - 1}), action('HIDE_MODAL'))
	assert.equal(overloaded.encounter.type, 'SHOP')
	assert.match(overloaded.message, /over capacity/)

	const pirates = advance(state, 0, 0.99)
	assert.equal(pirates.encounter.type, 'ATTACK')
	assert.equal(pirates.encounter.firepower, config.enemyFirepowerAvg)
	assert.equal(pirates.encounter.gold, config.enemyGoldAvg)
	assert.equal(pirates.skyship.crew, state.skyship.crew)
	assert.equal(advance(pirates), pirates)
	assert.equal(gameReducer(pirates, action('HIDE_MODAL')), pirates)

	const victory = gameReducer(pirates, attackChoice('fight', 0))
	assert.equal(victory.skyship.crew, state.skyship.crew)
	assert.equal(victory.skyship.gold, state.skyship.gold + pirates.encounter.gold)
	assert.equal(victory.encounter, null)

	const escape = gameReducer(pirates, attackChoice('runaway', 1))
	assert.equal(escape.skyship.crew, pirates.skyship.crew - 5)
	assert.equal(escape.skyship.gold, state.skyship.gold)
	assert.equal(escape.skyship.weight, pirates.skyship.weight - 5 * items.crew.weight)
	assert.equal(escape.encounter, null)

	const fatalEscape = gameReducer(
		withSupplies(pirates, {crew: 1}),
		attackChoice('runaway', 1),
	)
	assert.equal(fatalEscape.skyship.crew, 0)
	assert.equal(fatalEscape.status, false)
})

test('rejected trades and reactor changes report errors without spending resources', () => {
	const state = initialState()
	for (const resource of ['__proto__', null]) {
		const next = gameReducer(state, action('BUY_SUPPLIES', resource))
		assert.equal(next.skyship.gold, state.skyship.gold)
		assert.ok(next.message)
	}
	const poor = gameReducer(withSupplies(state, {gold: 0}), action('BUY_SUPPLIES', 'food'))
	assert.equal(poor.skyship.food, 2000)
	assert.equal(poor.skyship.gold, 0)
	assert.match(poor.message, /Not enough gold/)
	const short = gameReducer(withSupplies(state, {food: 29}), action('SELL_SUPPLIES', 'food'))
	assert.equal(short.skyship.food, 29)
	assert.equal(short.skyship.gold, state.skyship.gold)
	assert.match(short.message, /Not enough food/)
	const invalidReactor = gameReducer(state, action('SET_REACTOR', 7))
	assert.equal(invalidReactor.skyship.reactor, 2)
	assert.ok(invalidReactor.message)
})

test('the turn and modal flow advances the ship simulation', () => {
	let state = gameReducer(initialState(), action('SET_REACTOR', 6))
	state = advance(state)
	assert.equal(state.duration, 1)
	assert.equal(state.odometer, 430)
	assert.equal(state.skyship.food, 1880)
	assert.equal(state.skyship.fuel, 34)
	assert.equal(state.status, null)
	assert.equal(state.encounter, null)
	state = advance(state)
	assert.equal(state.duration, 2)
	assert.equal(state.odometer, 860)
	assert.equal(state.skyship.food, 1760)
	assert.equal(state.skyship.fuel, 28)

	const stranded = withSupplies(initialState(), {fuel: 1})
	const blocked = advance(stranded)
	assert.equal(blocked.duration, 0)
	assert.equal(blocked.skyship.fuel, 1)
	assert.equal(blocked.status, null)
	assert.match(blocked.message, /fuel/)

	const starving = advance(withSupplies(initialState(), {food: 7}))
	assert.equal(starving.duration, 0)
	assert.equal(starving.status, false)
	assert.match(starving.message, /food/)

	const strandedAfterSailing = advance(withSupplies(initialState(), {food: 121}))
	assert.equal(strandedAfterSailing.skyship.food, 1)
	assert.equal(strandedAfterSailing.status, false)
	assert.match(strandedAfterSailing.message, /not enough food/)
	const dock = advance(withSupplies(initialState(), {food: 121, gold: 100}), 0, 9.5 / 14)
	let resupplied = dock
	while (resupplied.skyship.food < 120) {
		resupplied = gameReducer(resupplied, action('BUY_SUPPLIES', 'food'))
	}
	assert.equal(gameReducer(resupplied, action('HIDE_MODAL')).status, null)
	assert.equal(gameReducer(dock, action('HIDE_MODAL')).status, false)
})

test('terminal turns close the dock, stop progression, and support a fresh expedition', () => {
	for (const fuel of [40, 2]) {
		const state = advance(withSupplies({...initialState(), odometer: config.finalMile - 1}, {fuel}))
		assert.equal(state.status, fuel === 40)
		assert.equal(state.encounter, null)
		assert.ok(state.message)
		const stopped = new Game(new Skyship(state.skyship), state)
		stopped.advanceDay()
		stopped.setReactor(1)
		stopped.tradeSupplies('food', true)
		assert.deepEqual(stopped.serialize(), state)
		assert.equal(gameReducer(state, action('SET_REACTOR', 1)), state)
		assert.equal(gameReducer(state, action('BUY_SUPPLIES', 'food')), state)
		assert.deepEqual(gameReducer(state, action('RESET_GAME')), initialState())
	}
})

test('a route with insufficient supplies can lose', () => {
	const game = new Game(new Skyship({...config.initial, fuel: 1, food: 119}))
	game.advanceDay({chance: 0, selection: 7 / 14})
	assert.equal(game.status, false)
	assert.ok(game.odometer < config.finalMile)
})

test('Game pauses for encounters and resolves them without a UI or reducer', () => {
	const game = new Game(new Skyship(config.initial))
	game.advanceDay({chance: 0, selection: 9.5 / 14})
	game.advanceDay({chance: config.eventRate})
	assert.equal(game.duration, 1)
	game.leaveDock()
	game.advanceDay({chance: 0, selection: 0.99, variation: 0.5})
	assert.equal(game.encounter.type, 'ATTACK')
	game.leaveDock()
	game.advanceDay({chance: config.eventRate})
	assert.equal(game.duration, 2)
	game.resolveAttack('fight', 0)
	assert.equal(game.encounter, null)
	assert.equal(game.skyship.gold, config.initial.gold + config.enemyGoldAvg)
})

test('a random dock encounter can resupply a run to the 1000-mile goal', () => {
	for (const [reactor, turns] of [[2, 7], [1, 14]]) {
		let state = gameReducer(initialState(), action('SET_REACTOR', reactor))
		let dockVisits = 0
		for (let turn = 0; state.status === null && turn < turns; turn += 1) {
			state = advance(state, 0, turn === 0 ? 9.5 / 14 : 7 / 14)
			if (state.encounter?.type === 'SHOP') {
				dockVisits += 1
				const remainingTurns = Math.ceil(
					(config.finalMile - state.odometer) / state.skyship.speed,
				)
				const foodPerTurn =
					state.skyship.crew * state.skyship.eatRate / items.food.weight
				while (state.skyship.food <= foodPerTurn * remainingTurns) {
					state = gameReducer(state, action('BUY_SUPPLIES', 'food'))
				}
			}
			if (state.encounter !== null) {
				state = gameReducer(state, action('HIDE_MODAL'))
			}
		}
		assert.equal(dockVisits, 1)
		assert.equal(state.status, true)
		assert.equal(state.duration, turns)
		assert.equal(state.odometer, config.finalMile)
	}
})
