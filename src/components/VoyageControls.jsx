import {getVoyageEstimates} from './gameUi.mjs'

const VoyageControls = ({game, dispatch, atShop, onOpenShop, combatReport}) => {
	const departureError = game.findDepartureError({leavingShop: atShop})
	const speedOptions = game.caravan.calculateFleetSpeedOptions()
	const {speed, foodPerDay, daysToDestination, foodDays, fuelDays} = getVoyageEstimates(game, speedOptions)

	return (
		<section className='panel voyage-plan' aria-labelledby='voyage-heading'>
			<header className='panel-heading'>
				<h2 className='section-title' id='voyage-heading'>Plan your voyage</h2>
			</header>
			<label className='field'>
				Fuel per day
				<select
					value={Object.hasOwn(speedOptions, game.fuelUse) ? game.fuelUse : ''}
					disabled={game.status !== null || (game.encounter !== null && !atShop) || !Object.keys(speedOptions).length}
					onChange={(event) => {
						dispatch({type: 'SET_FUEL', payload: Number(event.target.value)})
					}}
				>
					{!Object.hasOwn(speedOptions, game.fuelUse) && <option value=''>No speed available</option>}
					{Object.entries(speedOptions).map(([fuel, optionSpeed]) => (
						<option key={fuel} value={fuel} disabled={Number(fuel) > game.caravan.fuel}>
							{fuel} fuel / {optionSpeed} miles per day{Number(fuel) > game.caravan.fuel ? ' (not enough fuel)' : ''}
						</option>
					))}
				</select>
			</label>
			<p className='next-day'>
				Next day: <strong>{speed ?? 'unavailable'} miles</strong><br />{foodPerDay} food and {game.fuelUse} fuel
			</p>
			<details className='voyage-estimates'>
				<summary>Voyage estimates</summary>
				<p>Estimated to destination: {daysToDestination === null ? 'unavailable' : `${daysToDestination} days`}.</p>
				<p>At this rate: {foodDays === null ? 'unavailable' : `${foodDays} days of food`}, {fuelDays === null ? 'unavailable' : `${fuelDays} days of fuel`}.</p>
				<p>Estimates assume the current fleet and speed; encounters can change them.</p>
			</details>
			<div role='status'>
				<p className='voyage-message'>{game.message}</p>
				{game.status === null && departureError && (!game.encounter || atShop) && (
					<p className='voyage-message warning'>{departureError}</p>
				)}
				{combatReport && (
					<p className='voyage-message'>Last battle: {combatReport.hullDamage} hull damage, {combatReport.crewLost} crew lost, {combatReport.shipsLost} ships lost.</p>
				)}
			</div>
			{atShop && (
				<button className='game-button secondary-button' type='button' onClick={onOpenShop}>Open shop</button>
			)}
			{game.status === null ? (
				<button className='game-button' type='button' disabled={departureError !== null}
					onClick={() => {
						dispatch({type: 'ADVANCE_DAY', payload: {chance: Math.random(), shopChance: Math.random()}})
					}}
				>
					Set Sail
				</button>
			) : (
				<button className='game-button' type='button' onClick={() => {dispatch({type: 'RESET_GAME'})}}>
					New Expedition
				</button>
			)}
		</section>
	)
}

export default VoyageControls
