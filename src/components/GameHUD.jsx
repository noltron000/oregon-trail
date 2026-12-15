// the primary object in the app
const GameHUD = (props) => {
	return (
		<div className='view'>
			<span className='text'>Ship Status</span>
			<span className='text'>day: {props.ship.duration}</span>
			<span className='text'>crew: {props.ship.crew}</span>
			<span className='text'>food: {props.ship.food}</span>
			<span className='text'>gold: {props.ship.gold}</span>
			<span className='text'>fuel: {props.ship.fuel}</span>
			<span className='text'>cannons: {props.ship.cannons}</span>
			<span className='text'>plating: {props.ship.plating}</span>
			<span className='text'>speed: {props.ship.speed} miles per day</span>
			<span className='text'>
				cargo: {props.ship.weight.toLocaleString()} /{' '}
				{props.ship.maxWeight.toLocaleString()} lbs
			</span>
		</div>
	)
}

export default GameHUD
