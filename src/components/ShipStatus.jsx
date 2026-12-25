import config from '../data/gameConfig.json' with {type: 'json'}

const ShipStatus = ({game}) => {
	const caravan = game.caravan
	return (
		<>
			<section className='panel' aria-labelledby='progress-heading'>
				<div className='panel-heading'>
					<h2 className='section-title' id='progress-heading'>Your journey</h2>
					<span className='muted'>The road ahead</span>
				</div>
				<div className='route-summary'>
					<strong>{caravan.distance.toLocaleString()} miles</strong>
					<span className='muted'>of {config.finalMile.toLocaleString()} miles</span>
				</div>
				<progress value={caravan.distance} max={config.finalMile} aria-label='Distance traveled' />
				<dl className='resource-grid'>
					<div><dt>Active crew</dt><dd>{caravan.activePartyMembers.length}</dd></div>
					<div><dt>Food</dt><dd>{caravan.food.toLocaleString()}</dd></div>
					<div><dt>Fuel</dt><dd>{caravan.fuel.toLocaleString()}</dd></div>
					<div><dt>Gold</dt><dd>{caravan.gold.toLocaleString()}</dd></div>
				</dl>
			</section>
		</>
	)
}

export default ShipStatus
