// important items
import React from 'react'

// the primary object in the app
const GameHUD = (props) => {
	return (
		<div className='view'>
			<span className='text'>Game Hud</span>
			<span className='text'>day: {props.day}</span>
			<span className='text'>food: {props.food}</span>
			<span className='text'>gold: {props.gold}</span>
		</div>
	)
}

export default GameHUD
