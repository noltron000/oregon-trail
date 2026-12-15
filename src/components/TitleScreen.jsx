const TitleScreen = ({navigation: {navigate}}) => {
	return (
		<main className='view game-screen'>
			<h1
				className='text game-title'
			>
				Skyship Trail
			</h1>
			<div className='view game-control'>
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
		</main>
	)
}

export default TitleScreen
