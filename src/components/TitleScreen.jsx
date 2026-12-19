const TitleScreen = ({onStart}) => {
	return (
		<main className='view game-screen'>
			<h1 className='text game-title'>
				Skyship Trail
			</h1>
			<button
				className='game-button game-control'
				type='button'
				onClick={onStart}
			>
				New Game
			</button>
		</main>
	)
}

export default TitleScreen
