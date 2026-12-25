import {useLayoutEffect, useRef, useState} from 'react'
import ShipManagement from './ShipManagement.jsx'
import {shipLabel} from './gameUi.mjs'

const ShipCard = ({ship, shipIndex, enabled, onManage, children}) => {
	const name = shipLabel(ship, shipIndex)
	const state = ship.sold ? 'Sold' : ship.destroyed ? 'Destroyed' : ship.activeCrew.length === 0 ? 'Needs crew' : 'Ready'
	const stateClass = !ship.active ? 'inactive' : ship.activeCrew.length === 0 ? 'warning' : ''

	return (
		<article className='ship-card'>
			<header>
				<h3>{name}</h3>
				<span className={`ship-state ${stateClass}`}>{state}</span>
			</header>
			<p>{ship.hp} / {ship.hpMax} hull HP &middot; {ship.activeCrew.length} / {ship.maxCrew} crew &middot; {ship.cannons} / {ship.maxCannons} cannons</p>
			{ship.active && (
				<>
					<button className='game-button secondary-button manage-ship-button' type='button'
						disabled={!enabled}
						aria-label={`Manage ${name}`}
						onClick={onManage}
					>
						Manage ship
					</button>
					{children}
				</>
			)}
		</article>
	)
}

const FleetManagement = ({game, dispatch}) => {
	const [selectedShipIndex, setSelectedShipIndex] = useState(null)
	const headingRef = useRef(null)
	const focusHeading = useRef(false)
	const enabled = game.status === null && (!game.encounter || game.encounter.type === 'SHOP')
	const atShop = game.encounter?.type === 'SHOP'
	const fleet = game.caravan.fleet
	const ships = fleet.map((ship, index) => ({ship, index})).filter(({ship}) => !atShop || ship.active)

	useLayoutEffect(() => {
		if (focusHeading.current && selectedShipIndex === null) {
			headingRef.current?.focus()
			focusHeading.current = false
		}
		if (selectedShipIndex !== null && (!enabled || !fleet[selectedShipIndex]?.active)) {
			setSelectedShipIndex(null)
		}
	}, [enabled, fleet, selectedShipIndex])

	const removeShip = () => {
		focusHeading.current = true
		setSelectedShipIndex(null)
	}

	return (
		<section className={`fleet-management${atShop ? '' : ' panel'}`} aria-label={atShop ? 'Manage fleet at the supply dock' : 'Your fleet'}>
			<div className='panel-heading'>
				<h2 ref={headingRef} className='section-title' tabIndex={-1}>{atShop ? 'Manage your fleet' : 'Your fleet'}</h2>
				<span className='muted'>{game.caravan.activeShips.length} active ships</span>
			</div>
			{ships.length === 0 && <p className='muted'>No active ships available.</p>}
			<div className='fleet-list'>
				{ships.map(({ship, index}) => (
					<ShipCard key={index} ship={ship} shipIndex={index} enabled={enabled}
						onManage={() => {setSelectedShipIndex(index)}}
					>
						{enabled && selectedShipIndex === index && (
							<ShipManagement game={game} dispatch={dispatch} shipIndex={index}
								onClose={() => {setSelectedShipIndex(null)}}
								onShipRemoved={removeShip}
							/>
						)}
					</ShipCard>
				))}
			</div>
		</section>
	)
}

export default FleetManagement
