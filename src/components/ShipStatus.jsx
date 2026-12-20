import config from '../game/gameConfig.json' with {type: 'json'}

// the primary object in the app
const ShipStatus = (props) => {
	return (
		<section className='view'>
			<h2 className='text'>
				Ship Status
			</h2>

			<dl className='text ship-stats'>
				<div>
					<dt>Day:</dt>
					<dd>{props.ship.duration}</dd>
				</div>

				<div>
					<dt>Distance:</dt>
					<dd>
						{props.ship.odometer.toLocaleString()} /{' '}
						{config.finalMile.toLocaleString()} miles
						<progress
							value={props.ship.odometer}
							max={config.finalMile}
							aria-label='Distance traveled'
						/>
					</dd>
				</div>

				<div>
					<dt>Crew:</dt>
					<dd>{props.ship.crew}</dd>
				</div>

				<div>
					<dt>Food:</dt>
					<dd>{props.ship.food}</dd>
				</div>

				<div>
					<dt>Gold:</dt>
					<dd>{props.ship.gold}</dd>
				</div>

				<div>
					<dt>Fuel:</dt>
					<dd>{props.ship.fuel}</dd>
				</div>

				<div>
					<dt>Cannons:</dt>
					<dd>{props.ship.cannons}</dd>
				</div>

				<div>
					<dt>Plating:</dt>
					<dd>{props.ship.plating}</dd>
				</div>

				<div>
					<dt>Speed:</dt>
					<dd>{props.ship.speed} miles per day</dd>
				</div>

				<div>
					<dt>Cargo:</dt>
					<dd>
						{props.ship.weight.toLocaleString()} /{' '}
						{props.ship.maxWeight.toLocaleString()} lbs
					</dd>
				</div>
			</dl>
		</section>
	)
}

export default ShipStatus
