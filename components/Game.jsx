// important items
import React from 'react'
import {connect} from 'react-redux'

// functions etc
import {setOut, hideModal, showModal, checkGameOver} from '../actions/index.mjs'

// get components
import GameHUD from './GameHUD.jsx'
import GameGraphics from './GameGraphics.jsx'
import GameDialogue from './GameDialogue.jsx'
import GameButton from './GameButton.jsx'

// the primary object in the app
const Game = (props) => {
	return (
		<main
			className='view'
			style={styles.container}
		>
			<span className='text'>You are on the game screen</span>

			{/* these components are always drawn */}
			<GameHUD
				day={props.game.day}
				food={props.game.food}
				gold={props.game.gold}
			/>
			<GameGraphics />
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
					onClick={() => {
						props.setOut()
						props.showModal()
						props.checkGameOver()
					}}
				>
					Game Button
				</button>
			</div>

			{/* <GameButton type='set-out' /> */}
		</main>
	)
}

const mapStateToProps = (state) => {
	return {game: state.game}
}

const mapDispatchToProps = (state) => {
	return {
		setOut,
		showModal,
		hideModal,
		checkGameOver,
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
