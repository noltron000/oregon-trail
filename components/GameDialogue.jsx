// important items
import React, { Component, createRef } from 'react'
import { connect } from 'react-redux'

// functions etc
import { 
	setOut,
	buyFood,
	sellFood,
	hideModal,
	showModal,
	checkGameOver,
} from '../actions/index.mjs'

// the primary object in the app
class GameDialogue extends Component {
	dialogRef = createRef()

	componentDidMount() {
		this.syncModal()
	}

	componentDidUpdate() {
		this.syncModal()
	}

	syncModal = () => {
		const dialog = this.dialogRef.current
		if (this.props.game.modalVisible && !dialog.open) {
			dialog.showModal()
		} else if (!this.props.game.modalVisible && dialog.open) {
			dialog.close()
		}
	}

	render() {
		return (
				<dialog
					ref={this.dialogRef}
					className='game-dialogue'
					aria-labelledby='store-description'
					onCancel={ (event) => { event.preventDefault() } }
				>

					<div className='view' style={styles.popup}>
						<span className='text' id='store-description'>
							You found a food store.
							Do you want to buy something?
						</span>

						<div className='view' style={styles.buttonView}>
							<button
								className='game-button'
								type='button'
								disabled={ this.props.gold < 1 }
								// ^^^ THIS IS NOT ACTIVATING
								onClick={ () => {
									this.props.buyFood()
								}}
							>
								Buy Food (-1 Gold; +20 Food)
							</button>
						</div>

						<div className='view' style={styles.buttonView}>
							<button
								className='game-button'
								type='button'
								disabled={ this.props.food < 30 }
								// ^^^ THIS IS NOT ACTIVATING
								onClick={ () => {
									this.props.sellFood()
								}}
							>
								Sell Food (+1 Gold; -30 Food)
							</button>
						</div>

						<div className='view' style={styles.buttonView}>
							<button
								className='game-button'
								type='button'
								onClick={ () => {
									this.props.hideModal()
								}}
							>
								Leave Store
							</button>
						</div>
					</div>

				</dialog>
		)
	}
}

const mapStateToProps = (state) => {
	return { game: state.game }
}

const mapDispatchToProps = (state) => {
	return { 
		setOut,
		buyFood,
		sellFood,
		hideModal,
		showModal,
		checkGameOver,
	}
}

GameDialogue = connect(mapStateToProps, mapDispatchToProps())(GameDialogue)
export default GameDialogue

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
