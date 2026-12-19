import {useReducer} from 'react'
import {getDepartureError} from '../game/galleon.mjs'
import gameReducer, {createInitialState} from '../reducers/gameReducer.mjs'
import GameDialogue from './GameDialogue.jsx'
import ShipStatus from './ShipStatus.jsx'

// the primary object in the app
const Game = () => {
	const [game, dispatch] = useReducer(gameReducer, undefined, createInitialState)
	const departureError = getDepartureError(game)
	return (
		<main className='view game-screen'>
			<span className='text'>{game.name}</span>

			{/* these components are always drawn */}
			<ShipStatus ship={game} />
			<label className='text'>
				Reactor fuel cores per day{' '}
				<select
					value={game.reactor}
					disabled={game.status !== null}
					onChange={(event) => {
						dispatch({type: 'SET_REACTOR', payload: Number(event.target.value)})
					}}
				>
					{[1, 2, 3, 4, 5, 6].map((cores) => (
						<option
							key={cores}
							value={cores}
						>
							{cores}
						</option>
					))}
				</select>
			</label>
			<span
				className='text'
				role='status'
			>
				{game.message || (game.status === null ? departureError : '')}
			</span>
			<GameDialogue
				game={game}
				dispatch={dispatch}
			/>
			<section
				className='voyage-log'
				aria-label='Voyage log'
			>
				<h2 className='text'>Voyage log</h2>
				<ol reversed>
					{game.log.slice().reverse().map((entry, index) => (
						<li key={index}>
							Day {entry.day}: {entry.text}
						</li>
					))}
				</ol>
			</section>

			<div className='view game-control'>
				<button
					className='game-button'
					type='button'
					disabled={game.status !== null || departureError !== null}
					onClick={() => {
						dispatch({
							type: 'ADVANCE_DAY',
							payload: {
								chance: Math.random(),
								selection: Math.random(),
								variation: Math.random(),
							},
						})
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
