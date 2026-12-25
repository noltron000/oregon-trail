import {useState} from 'react'
import gameReducer, {createInitialState} from '../reducers/gameReducer.mjs'
import GameDialogue from './GameDialogue.jsx'
import FleetManagement from './FleetManagement.jsx'
import ShipStatus from './ShipStatus.jsx'
import {getCombatReport, getVoyageEstimates} from './gameUi.mjs'

const Game = () => {
	const [game, setGame] = useState(createInitialState)
	const [combatReport, setCombatReport] = useState(null)
	const dispatch = (action) => {
		const next = gameReducer(game, action)
		if (action.type === 'RESOLVE_ENCOUNTER') {
			setCombatReport(getCombatReport(game, next))
		}
		else if (action.type === 'ADVANCE_DAY' || action.type === 'RESET_GAME') {
			setCombatReport(null)
		}
		setGame(next)
	}
	const departureError = game.findDepartureError() ??
		(game.caravan.activeShips.some((ship) => ship.activeCrew.length === 0)
			? 'Every active ship needs an active crewmate before sailing.' : null)
	const speedOptions = game.caravan.calculateFleetSpeedOptions()
	const {speed, foodPerDay, daysToDestination, foodDays, fuelDays} = getVoyageEstimates(game, speedOptions)

	return (
		<main className='game-screen voyage-screen'>
			<div className='dashboard'>
				<header className='voyage-header'>
					<div>
						<p className='eyebrow'>A journey through the skies</p>
						<h1 className='game-title'>Skyship Trail</h1>
					</div>
					<span className='header-day'>Expedition day {game.caravan.days}</span>
				</header>
				<div className='dashboard-grid'>
					<div className='dashboard-main'>
						<ShipStatus game={game} />
						<FleetManagement game={game} dispatch={dispatch} />
					</div>
					<aside className='dashboard-side' aria-label='Voyage controls and log'>
						<section className='panel voyage-plan' aria-labelledby='voyage-heading'>
							<div className='panel-heading'>
								<h2 className='section-title' id='voyage-heading'>Plan your voyage</h2>
							</div>
							<label className='field'>
								Fuel per day
								<select
									value={Object.hasOwn(speedOptions, game.fuelUse) ? game.fuelUse : ''}
									disabled={game.status !== null || game.encounter !== null || !Object.keys(speedOptions).length}
									onChange={(event) => {
										dispatch({type: 'SET_FUEL', payload: Number(event.target.value)})
									}}
								>
									{!Object.hasOwn(speedOptions, game.fuelUse) && <option value=''>No speed available</option>}
									{Object.entries(speedOptions).map(([fuel, optionSpeed]) => (
										<option key={fuel} value={fuel} disabled={Number(fuel) > game.caravan.fuel}>
											{fuel} fuel / {optionSpeed} miles per day{Number(fuel) > game.caravan.fuel ? ' (not enough fuel)' : ''}
										</option>
									))}
								</select>
							</label>
							<p className='next-day'>Next day: <strong>{speed ?? 'unavailable'} miles</strong><br />{foodPerDay} food and {game.fuelUse} fuel</p>
							<details className='voyage-estimates'>
								<summary>Voyage estimates</summary>
								<p>Estimated to destination: {daysToDestination === null ? 'unavailable' : `${daysToDestination} days`}.</p>
								<p>At this rate: {foodDays === null ? 'unavailable' : `${foodDays} days of food`}, {fuelDays === null ? 'unavailable' : `${fuelDays} days of fuel`}.</p>
								<p>Estimates assume the current fleet and speed; encounters can change them.</p>
							</details>
							<div role='status'>
								<p className='voyage-message'>{game.message}</p>
								{game.status === null && departureError && !game.encounter && (
									<p className='voyage-message warning'>{departureError}</p>
								)}
								{combatReport && (
									<p className='voyage-message'>Last battle: {combatReport.hullDamage} hull damage, {combatReport.crewLost} crew lost, {combatReport.shipsLost} ships lost.</p>
								)}
							</div>
							{game.status === null ? (
								<button className='game-button' type='button' disabled={departureError !== null}
									onClick={() => {
										dispatch({type: 'ADVANCE_DAY', payload: {chance: Math.random(), shopChance: Math.random()}})
									}}
								>
									Set Sail
								</button>
							) : (
								<button className='game-button' type='button'
									onClick={() => {dispatch({type: 'RESET_GAME'})}}
								>
									New Expedition
								</button>
							)}
						</section>
						<section className='panel voyage-log' aria-label='Voyage log'>
							<div className='panel-heading'><h2 className='section-title'>Voyage log</h2></div>
							<ol reversed>
								{game.log.slice().reverse().map((entry, index) => (
									<li key={index}>Day {entry.day}: {entry.text}</li>
								))}
							</ol>
						</section>
					</aside>
				</div>
			</div>
			<GameDialogue game={game} dispatch={dispatch} />
		</main>
	)
}

export default Game
