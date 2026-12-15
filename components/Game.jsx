// important items
import React, { Component } from 'react'
import { connect } from 'react-redux'
import {
	View,
	Text,
	Button,
	StyleSheet,
} from 'react-native'

// functions etc
import { 
	setOut,
	hideModal,
	showModal,
	checkGameOver,
} from '../actions/index.mjs'

// get components
import GameHUD from './GameHUD.jsx'
import GameGraphics from './GameGraphics.jsx'
import GameDialogue from './GameDialogue.jsx'
import GameButton from './GameButton.jsx'

// the primary object in the app
class Game extends Component {
	render() {
		return (
			<View style={styles.container}>
				<Text>You are on the game screen</Text>

				{/* these components are always drawn */}
				<GameHUD
					day = {this.props.game.day}
					food = {this.props.game.food}
					gold = {this.props.game.gold}
				/>
				<GameGraphics />
				{/* appears when there is a player option */}
				<GameDialogue />
				{/* progresses game objective next encounter */}

				<View style={styles.buttonView}>
					<Button
						title='Game Button'
						onPress={()=>{
							this.props.setOut()
							this.props.showModal()
							this.props.checkGameOver()
						}}
					/>
				</View>

				{/* <GameButton type='set-out' /> */}
			</View>
		)
	}
}

const mapStateToProps = (state) => {
	return { game: state.game }
}

const mapDispatchToProps = (state) => {
	return { 
		setOut,
		showModal,
		hideModal,
		checkGameOver,
	}
}

Game = connect(mapStateToProps, mapDispatchToProps())(Game)
export default Game

// TODO: move to external stylesheet
const styles = StyleSheet.create({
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
})
