const TitleScreen = ({onStart}) => {
	return (
		<main className='view game-screen title-screen'>
			<div className='title-card'>
				<p className='eyebrow'>An expedition among the clouds</p>
				<h1 className='game-title'>Skyship Trail</h1>
				<p className='title-description'>Gather your fleet, look after your crew, and find your way across the skies.</p>
				<button className='game-button' type='button' onClick={onStart}>
					New Game
				</button>
			</div>
		</main>
	)
}

export default TitleScreen
