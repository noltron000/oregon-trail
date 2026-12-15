// important items
import {connect} from 'react-redux'

// functions etc
import {
	setOut,
	hideModal,
	showModal,
	checkGameOver,
	setReactor,
	resetGame,
	rollEncounter,
} from '../actions/index.mjs'
import {getDepartureError} from '../game/galleon.mjs'

// get components
import GameHUD from './GameHUD.jsx'
import GameGraphics from './GameGraphics.jsx'
import GameDialogue from './GameDialogue.jsx'

// the primary object in the app
const Game = (props) => {
	const departureError = getDepartureError(props.game)
	return (
		<main
			className='view'
			style={styles.container}
		>
			<span className='text'>{props.game.name}</span>

			{/* these components are always drawn */}
			<GameHUD ship={props.game} />
			<GameGraphics odometer={props.game.odometer} />
			<label className='text'>
				Reactor fuel cores per day{' '}
				<select
					value={props.game.reactor}
					disabled={props.game.status !== null}
					onChange={(event) => {
						props.setReactor(Number(event.target.value))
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
				{props.game.message || (props.game.status === null ? departureError : '')}
			</span>
			{/* appears when there is a player option */}
			<GameDialogue />
			{/* progresses game objective next encounter */}

			<div
				className='view'
				style={styles.buttonView}
			>
				<button
					className='game-button'
					type='button'
					disabled={props.game.status !== null || departureError !== null}
					onClick={() => {
						props.setOut()
						props.showModal()
						props.checkGameOver()
						props.rollEncounter()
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
					disabled={props.game.status !== null}
					onClick={() => {
						props.showModal()
					}}
				>
					Supply Dock
				</button>
			</div>
			{props.game.status !== null && (
				<div
					className='view'
					style={styles.buttonView}
				>
					<button
						className='game-button'
						type='button'
						onClick={() => {
							props.resetGame()
						}}
					>
						New Expedition
					</button>
				</div>
			)}

			{/* <GameButton type='set-out' /> */}
		</main>
	)
}

const mapStateToProps = (state) => {
	return {game: state.game}
}

const mapDispatchToProps = () => {
	return {
		setOut,
		showModal,
		hideModal,
		checkGameOver,
		setReactor,
		resetGame,
		rollEncounter,
	}
}

const ConnectedGame = connect(mapStateToProps, mapDispatchToProps())(Game)

// TODO: move to external stylesheet
const styles = {
	container: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#fff',
	},
	popup: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#000C',
	},
	buttonView: {
		marginTop: 10,
		width: 200,
	},
	statHUD: {
		position: 'absolute',
	},
}

export default ConnectedGame
