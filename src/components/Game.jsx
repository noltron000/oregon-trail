import {useReducer} from 'react'
import {getDepartureError} from '../game/galleon.mjs'
import gameReducer, {createInitialState} from '../reducers/gameReducer.mjs'
import GameDialogue from './GameDialogue.jsx'
import GameGraphics from './GameGraphics.jsx'
import GameHUD from './GameHUD.jsx'

// the primary object in the app
const Game = () => {
	const [game, dispatch] = useReducer(gameReducer, undefined, createInitialState)
	const departureError = getDepartureError(game)
	return (
		<main
			className='view'
			style={styles.container}
		>
			<span className='text'>{game.name}</span>

			{/* these components are always drawn */}
			<GameHUD ship={game} />
			<GameGraphics odometer={game.odometer} />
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

			<div
				className='view'
				style={styles.buttonView}
			>
				<button
					className='game-button'
					type='button'
					disabled={game.status !== null || departureError !== null}
					onClick={() => {
						dispatch({type: 'SET_OUT'})
						dispatch({type: 'SHOW_MODAL'})
						dispatch({type: 'CHECK_GAME_OVER'})
						dispatch({
							type: 'ROLL_ENCOUNTER',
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
			<div
				className='view'
				style={styles.buttonView}
			>
				<button
					className='game-button'
					type='button'
					disabled={game.status !== null}
					onClick={() => {
						dispatch({type: 'SHOW_MODAL'})
					}}
				>
					Supply Dock
				</button>
			</div>
			{game.status !== null && (
				<div
					className='view'
					style={styles.buttonView}
				>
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

// TODO: move to external stylesheet
const styles = {
	container: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#fff',
	},
	buttonView: {
		marginTop: 10,
		width: 200,
	},
}

export default Game
