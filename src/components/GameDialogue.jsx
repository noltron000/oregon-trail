import {useLayoutEffect, useRef} from 'react'
import items from '../data/items.json' with {type: 'json'}
import FleetManagement from './FleetManagement.jsx'
import {confirmAction} from './gameUi.mjs'

const GameDialogue = ({game, dispatch}) => {
	const dialogRef = useRef(null)
	const modalVisible = game.status === null && game.encounter !== null
	const gold = game.caravan.gold
	const enemy = game.encounter?.type === 'ATTACK' ? game.encounter.enemy : null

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
				<div>
					<p className='eyebrow'>{game.encounter?.type === 'SHOP' ? 'A welcome stop' : 'Encounter'}</p>
					<h2 className='section-title' id='encounter-description'>
						{game.encounter?.type === 'SHOP' ? 'Supply dock' : 'Sky bandits'}
					</h2>
					<p className='muted'>{game.encounter?.type === 'SHOP'
						? 'Trade, tend to your fleet, and prepare for the journey ahead.'
						: 'Sky bandits are attacking the caravan.'}</p>
				</div>
				{game.encounter?.type === 'SHOP' ? (
					<>
						<div className='shop-resources'>
							Food: {game.caravan.food} | Fuel: {game.caravan.fuel} | Gold: {gold}
						</div>
						<div className='shop-grid'>
							{['food', 'fuel'].map((resource) => {
								const item = items[resource]
								const sellPrice = Math.round(item.basePrice * item.sellRate)
								return (
									<section className='shop-trade' key={resource}>
										<h3>{item.label}</h3>
										<button className='game-button' type='button'
											disabled={gold < item.basePrice}
											onClick={() => {dispatch({type: 'TRADE_SUPPLIES', payload: {resource, buying: true}})}}
										>
											Buy {item.buyAmount} {item.label} (-{item.basePrice} Gold)
										</button>
										<button className='game-button secondary-button' type='button'
											disabled={game.caravan[resource] < item.sellAmount}
											onClick={() => {dispatch({type: 'TRADE_SUPPLIES', payload: {resource, buying: false}})}}
										>
											Sell {item.sellAmount} {item.label} (+{sellPrice} Gold)
										</button>
									</section>
								)
							})}
						</div>
						<FleetManagement game={game} dispatch={dispatch} />
						<div className='dialogue-footer'>
							<span className='muted' role='status'>{game.message}</span>
							<button className='game-button' type='button'
								onClick={() => {
									if (game.caravan.activePartyMembers.length > 0) {
										dispatch({type: 'LEAVE_SHOP'})
									}
									else {
										confirmAction('There are no active crewmates. Leaving will end the expedition. Leave anyway?', () => {
											dispatch({type: 'LEAVE_SHOP'})
										})
									}
								}}
							>
								Leave shop
							</button>
						</div>
					</>
				) : (
					<>
						{enemy && (
							<>
								<div className='encounter-summary'>
									<p><strong>Your fleet:</strong> {game.caravan.activeShips.length} ships, {game.caravan.activePartyMembers.length} crew, {game.caravan.activeShips.reduce((total, currentShip) => (total + currentShip.cannons), 0)} cannons.</p>
									<p><strong>Bandits:</strong> {enemy.activeShips.length} ships, {enemy.activePartyMembers.length} crew, {enemy.activeShips.reduce((total, currentShip) => (total + currentShip.cannons), 0)} cannons.</p>
								</div>
								<p className='muted'>Both fleets fire once, then surviving crews fight.</p>
							</>
						)}
						<div className='dialogue-footer'>
							<button className='game-button' type='button'
								onClick={() => {dispatch({type: 'RESOLVE_ENCOUNTER'})}}
							>
								Fight
							</button>
						</div>
					</>
				)}
			</div>
		</dialog>
	)
}

export default GameDialogue
