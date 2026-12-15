// important items
import React, { Component } from 'react'

// the primary object in the app
class GameHUD extends Component {
	render() {
		return (
			<div className='view'>
				<span className='text'>Game Hud</span>
				<span className='text'>day: {this.props.day}</span>
				<span className='text'>food: {this.props.food}</span>
				<span className='text'>gold: {this.props.gold}</span>
			</div>
		)
	}
}

export default GameHUD
