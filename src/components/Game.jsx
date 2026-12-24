import {useState} from 'react'
import gameReducer, {createInitialState} from '../reducers/gameReducer.mjs'
import GameDialogue from './GameDialogue.jsx'
import ShipStatus from './ShipStatus.jsx'

const Game = () => {
	const [game, setGame] = useState(createInitialState)
	const dispatch = (action) => {
		setGame(gameReducer(game, action))
	}
	const departureError = game.findDepartureError()
	const speedOptions = game.caravan.calculateFleetSpeedOptions()

	return (
		<main className='view game-screen'>
			<ShipStatus game={game} />

			<label className='text'>
				Fuel per day{' '}
				<select
					value={game.fuelUse}
					disabled={game.status !== null || game.encounter !== null}
					onChange={(event) => {
						dispatch({type: 'SET_FUEL', payload: Number(event.target.value)})
					}}
				>
					{Object.entries(speedOptions).map(([fuel, speed]) => (
						<option key={fuel} value={fuel}>
							{fuel} ({speed} miles per day)
						</option>
					))}
				</select>
			</label>

			<span className='text' role='status'>
				{game.status === null && departureError && !game.encounter ? departureError : game.message}
			</span>

			<GameDialogue game={game} dispatch={dispatch} />

			<section className='voyage-log' aria-label='Voyage log'>
				<h2 className='text'>Voyage log</h2>
				<ol reversed>
					{game.log.slice().reverse().map((entry, index) => (
						<li key={index}>Day {entry.day}: {entry.text}</li>
					))}
				</ol>
			</section>

			<div className='view game-control'>
				<button
					className='game-button'
					type='button'
					disabled={departureError !== null}
					onClick={() => {
						dispatch({type: 'ADVANCE_DAY', payload: {chance: Math.random(), shopChance: Math.random()}})
					}}
				>
					Set Sail
				</button>
			</div>

			{game.status !== null && (
				<div className='view game-control'>
					<button
						className='game-button'
						type='button'
						onClick={() => {
							dispatch({type: 'RESET_GAME'})
						}}
					>
						New Expedition
					</button>
				</div>
			)}
		</main>
	)
}

export default Game
