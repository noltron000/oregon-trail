import React from 'react'

const TitleScreen = (props) => {
	const {navigation} = props
	const {navigate} = navigation
	return (
		<main
			className='view'
			style={styles.container}
		>
			<h1
				className='text'
				style={styles.title}
			>
				Oregon Trail
			</h1>
			<div
				className='view'
				style={styles.buttonView}
			>
				<button
					className='game-button'
					type='button'
					onClick={() => {
						navigate('Game')
					}}
				>
					New Game
				</button>
			</div>
			<div
				className='view'
				style={styles.buttonView}
			>
				<button
					className='game-button'
					type='button'
					onClick={() => {
						console.log('')
					}}
				>
					Settings
				</button>
			</div>
			<div
				className='view'
				style={styles.buttonView}
			>
				<button
					className='game-button'
					type='button'
					onClick={() => {
						console.log('goodbye')
					}}
				>
					Exit
				</button>
			</div>
		</main>
	)
}

// TODO: move to external stylesheet
const styles = {
	container: {
		flex: 1,
		backgroundColor: '#fff',
		justifyContent: 'center',
		alignItems: 'center',
	},
	buttonView: {
		marginTop: 10,
		width: 200,
	},
	title: {
		fontSize: 24,
		fontWeight: 'bold',
		textAlign: 'center',
	},
}

export default TitleScreen
