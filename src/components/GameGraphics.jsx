import config from '../game/configuration.mjs'

// the primary object in the app
const GameGraphics = (props) => {
	return (
		<div className='view'>
			<span className='text'>
				distance: {props.odometer.toLocaleString()} / {config.finalMile.toLocaleString()}{' '}
				miles
			</span>
			<progress
				value={props.odometer}
				max={config.finalMile}
				aria-label='Distance traveled'
			/>
		</div>
	)
}

export default GameGraphics
