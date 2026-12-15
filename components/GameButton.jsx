// important items
import React from 'react'

// the primary object in the app
const GameButton = () => {
	return (
		<div className='view'>
			<button
				className='game-button'
				type='button'
				onClick={() => {
					console.log('hello world')
				}}
			>
				Game Button
			</button>
		</div>
	)
}

export default GameButton
