import config from '../data/gameConfig.json' with {type: 'json'}

const ShipStatus = ({game}) => {
	const caravan = game.caravan
	return (
		<section className='view'>
			<h2 className='text'>
				Caravan Status
			</h2>

			<dl className='text ship-stats'>
				<div>
					<dt>Day:</dt>
					<dd>{caravan.days}</dd>
				</div>

				<div>
					<dt>Distance:</dt>
					<dd>
						{caravan.distance.toLocaleString()} /{' '}
						{config.finalMile.toLocaleString()} miles
						<progress
							value={caravan.distance}
							max={config.finalMile}
							aria-label='Distance traveled'
						/>
					</dd>
				</div>

				<div>
					<dt>Crew:</dt>
					<dd>{caravan.activePartyMembers.length}</dd>
				</div>

				<div>
					<dt>Food:</dt>
					<dd>{caravan.food}</dd>
				</div>

				<div>
					<dt>Fuel:</dt>
					<dd>{caravan.fuel}</dd>
				</div>

				<div>
					<dt>Gold:</dt>
					<dd>{caravan.gold}</dd>
				</div>

				{caravan.fleet.map((ship, index) => (
					<div key={index}>
						<dt>{ship.name}:</dt>
						<dd>
							{ship.hp} / {ship.hpMax} HP; {ship.activeCrew.length}/{ship.maxCrew} crew; {ship.cannons}/{ship.maxCannons} cannons
						</dd>
					</div>
				))}
			</dl>
		</section>
	)
}

export default ShipStatus
