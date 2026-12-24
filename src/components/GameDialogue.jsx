import {Fragment, useLayoutEffect, useRef, useState} from 'react'
import items from '../data/items.json' with {type: 'json'}

const GameDialogue = ({game, dispatch}) => {
	const dialogRef = useRef(null)
	const [shipIndex, setShipIndex] = useState(0)
	const [crewIndex, setCrewIndex] = useState(0)
	const modalVisible = game.status === null && game.encounter !== null
	const activeShips = game.caravan.fleet
		.map((ship, index) => ({ship, index}))
		.filter(({ship}) => (ship.active))
	const selection = activeShips.find(({index}) => (index === shipIndex)) ?? activeShips[0]
	const ship = selection?.ship
	const selectedShipIndex = selection?.index
	const activeCrew = ship?.crew
		.map((crewmate, index) => ({crewmate, index}))
		.filter(({crewmate}) => (crewmate.active)) ?? []
	const crewSelection = activeCrew.find(({index}) => (index === crewIndex)) ?? activeCrew[0]
	const crewmate = crewSelection?.crewmate
	const selectedCrewIndex = crewSelection?.index
	const gold = game.caravan.gold

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (modalVisible && !dialog.open) {
			dialog.showModal()
		}
		else if (!modalVisible && dialog.open) {
			dialog.close()
		}
	}, [modalVisible])

	return (
		<dialog
			ref={dialogRef}
			className='game-dialogue'
			aria-labelledby='encounter-description'
			onCancel={(event) => {
				event.preventDefault()
			}}
		>
			<div className='view game-popup'>
				<span className='text' id='encounter-description'>
					{game.encounter?.type === 'SHOP'
						? 'The caravan found a supply dock.'
						: 'Sky bandits are attacking the caravan.'}
				</span>
				{game.encounter?.type === 'SHOP' ? (
					<>
						<span className='text'>
							Food: {game.caravan.food} | Fuel: {game.caravan.fuel} | Gold: {gold}
						</span>
						<label className='text'>
							Ship{' '}
							<select
								value={selectedShipIndex ?? ''}
								onChange={(event) => {
									setShipIndex(Number(event.target.value))
									setCrewIndex(0)
								}}
							>
								{activeShips.map(({ship, index}) => (
									<option key={index} value={index}>
										{ship.name || `Ship ${index + 1}`} ({ship.hp}/{ship.hpMax} HP; {ship.activeCrew.length}/{ship.maxCrew} crew; {ship.cannons}/{ship.maxCannons} cannons)
									</option>
								))}
							</select>
						</label>
						<label className='text'>
							Crewmate{' '}
							<select
								value={selectedCrewIndex ?? ''}
								disabled={!crewmate}
								onChange={(event) => {
									setCrewIndex(Number(event.target.value))
								}}
							>
								{activeCrew.map(({crewmate, index}) => (
									<option key={index} value={index}>
										{crewmate.name || `Crewmate ${index + 1}`} ({crewmate.hp}/{crewmate.hpMax} HP)
									</option>
								))}
							</select>
						</label>
						{['food', 'fuel', 'cannons', 'crew'].map((resource) => {
							const item = items[resource]
							const label = resource === 'cannons' ? 'Cannon'
								: resource === 'crew' ? 'Crewmate' : item.label
							const sellPrice = Math.round(item.basePrice * item.sellRate)
							const available = resource === 'crew' ? activeCrew.length
								: resource === 'cannons' ? (ship?.cannons ?? 0)
									: game.caravan[resource]
							const trade = (buying) => {
								dispatch({
									type: 'TRADE_SUPPLIES',
									payload: {resource, buying, shipIndex: selectedShipIndex, crewIndex: selectedCrewIndex},
								})
							}
							return (
								<Fragment key={resource}>
									<button className='game-button' type='button'
										disabled={gold < item.basePrice || ((resource === 'crew' || resource === 'cannons') && !ship) ||
											(resource === 'cannons' && ship && ship.cannons + item.buyAmount > ship.maxCannons) ||
											(resource === 'crew' && ship && activeCrew.length >= ship.maxCrew)}
										onClick={() => {trade(true)}}
									>
										{resource === 'crew' ? 'Hire' : 'Buy'} {item.buyAmount} {label} (-{item.basePrice} Gold)
									</button>
									<button className='game-button' type='button'
										disabled={available < item.sellAmount}
										onClick={() => {trade(false)}}
									>
										{resource === 'crew' ? 'Release' : 'Sell'} {item.sellAmount} {label} (+{sellPrice} Gold)
									</button>
								</Fragment>
							)
						})}
						<button className='game-button' type='button'
							disabled={!ship || ship.hp >= ship.hpMax || gold < items.hullRepair.basePrice}
							onClick={() => {dispatch({type: 'REPAIR_HULL', payload: {shipIndex: selectedShipIndex}})}}
						>
							Repair up to {items.hullRepair.repairAmount} Hull HP (-{items.hullRepair.basePrice} Gold)
						</button>
						<button className='game-button' type='button'
							disabled={!crewmate || crewmate.hp >= crewmate.hpMax || gold < items.crewHealing.basePrice}
							onClick={() => {dispatch({type: 'HEAL_CREWMATE', payload: {shipIndex: selectedShipIndex, crewIndex: selectedCrewIndex}})}}
						>
							Heal up to {items.crewHealing.repairAmount} Crew HP (-{items.crewHealing.basePrice} Gold)
						</button>
						<span className='text' role='status'>{game.message}</span>
						<button className='game-button' type='button'
							onClick={() => {dispatch({type: 'LEAVE_SHOP'})}}
						>
							Leave shop
						</button>
					</>
				) : (
					<button className='game-button' type='button'
						onClick={() => {dispatch({type: 'RESOLVE_ENCOUNTER'})}}
					>
						Fight
					</button>
				)}
			</div>
		</dialog>
	)
}

export default GameDialogue
