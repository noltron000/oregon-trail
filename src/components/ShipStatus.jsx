import config from '../game/gameConfig.json' with {type: 'json'}

// the primary object in the app
const ShipStatus = ({game}) => {
	const ship = game.skyship
	return (
		<section className='view'>
			<h2 className='text'>
				Ship Status
			</h2>

			<dl className='text ship-stats'>
				<div>
					<dt>Day:</dt>
					<dd>{game.duration}</dd>
				</div>

				<div>
					<dt>Distance:</dt>
					<dd>
						{game.odometer.toLocaleString()} /{' '}
						{config.finalMile.toLocaleString()} miles
						<progress
							value={game.odometer}
							max={config.finalMile}
							aria-label='Distance traveled'
						/>
					</dd>
				</div>

				<div>
					<dt>Crew:</dt>
					<dd>{ship.crew}</dd>
				</div>

				<div>
					<dt>Food:</dt>
					<dd>{ship.food}</dd>
				</div>

				<div>
					<dt>Gold:</dt>
					<dd>{ship.gold}</dd>
				</div>

				<div>
					<dt>Fuel:</dt>
					<dd>{ship.fuel}</dd>
				</div>

				<div>
					<dt>Cannons:</dt>
					<dd>{ship.cannons}</dd>
				</div>

				<div>
					<dt>Plating:</dt>
					<dd>{ship.plating}</dd>
				</div>

				<div>
					<dt>Speed:</dt>
					<dd>{ship.speed} miles per day</dd>
				</div>

				<div>
					<dt>Cargo:</dt>
					<dd>
						{ship.weight.toLocaleString()} /{' '}
						{ship.maxWeight.toLocaleString()} lbs
					</dd>
				</div>
			</dl>
		</section>
	)
}

export default ShipStatus
