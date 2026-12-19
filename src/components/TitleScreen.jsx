const TitleScreen = ({onStart}) => {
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
					onClick={onStart}
				>
					New Game
				</button>
			</div>
		</main>
	)
}

export default TitleScreen
