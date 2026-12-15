// important items
import React, { Component } from 'react'

// the primary object in the app
class GameButton extends Component {
	render() {
		return (
			<div className='view'>
				<button
					className='game-button'
					type='button'
					onClick={()=>{console.log('hello world')}}
				>
					Game Button
				</button>
			</div>
		)
	}
}

export default GameButton
