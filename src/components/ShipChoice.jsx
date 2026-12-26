import {shipLabel} from './gameUi.mjs'

const ShipChoice = ({ship, shipIndex, disabled, onSelect}) => {
	const state = ship.sold ? 'Sold' : ship.abandoned ? 'Abandoned' : ship.destroyed ? 'Destroyed' : ship.activeCrew.length === 0 ? 'Needs crew' : 'Ready'
	const stateClass = !ship.active ? 'inactive' : ship.activeCrew.length === 0 ? 'warning' : ''

	return (
		<li>
			<button className='ship-card fleet-ship-button' type='button' disabled={disabled} onClick={onSelect}>
				<strong>{shipLabel(ship, shipIndex)}</strong>
				<span className={`ship-state ${stateClass}`}>{state}</span>
				<span className='fleet-ship-stats'>
					{ship.hp} / {ship.maxHp} hull HP &middot; {ship.activeCrew.length} / {ship.maxCrew} crew &middot; {ship.cannons} / {ship.maxCannons} cannons
				</span>
			</button>
		</li>
	)
}

export default ShipChoice
