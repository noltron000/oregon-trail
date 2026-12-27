import {useLayoutEffect, useRef, useState} from 'react'
import items from '../data/items.json' with {type: 'json'}
import ShipChoice from './ShipChoice.jsx'
import {confirmAction, crewLabel, shipLabel, shipSaleConfirmation} from './gameUi.mjs'

const getShopActions = (game) => {
	const caravan = game.caravan
	const ships = caravan.fleet.map((ship, shipIndex) => ({ship, shipIndex})).filter(({ship}) => ship.active)
	const crew = ships.flatMap(({ship, shipIndex}) => ship.crew.map((crewmate, crewIndex) => ({
		ship, shipIndex, crewmate, crewIndex,
	})).filter(({crewmate}) => crewmate.active))
	const actions = []

	for (const resource of ['food', 'fuel', 'cannons', 'crew']) {
		const item = items[resource]
		for (const buying of [true, false]) {
			const amount = buying ? item.buyAmount : item.sellAmount
			const price = buying ? item.basePrice : Math.round(item.basePrice * item.sellRate)
			const label = `${buying ? 'Buy' : 'Sell'} ${item.label}`
			const detail = `${amount} ${item.label.toLowerCase()} (${buying ? '-' : '+'}${price} gold)`
			let targets = null
			let targetType = null
			let reason = buying && caravan.gold < price ? 'Not enough gold.' : null
			if (resource === 'food' || resource === 'fuel') {
				if (!buying && caravan[resource] < amount) reason = 'Not enough supplies.'
			}
			else if (resource === 'crew' && !buying) {
				targetType = 'crew'
				targets = caravan.activePartyMembers.length > 1 ? crew : []
				if (!targets.length) reason = 'Cannot sell the last active crewmate.'
			}
			else {
				targetType = 'ship'
				targets = ships.filter(({ship}) => resource === 'crew'
					? ship.activeCrew.length < ship.maxCrew
					: buying ? ship.cannons + amount <= ship.maxCannons : ship.cannons >= amount)
				if (!targets.length && !reason) reason = 'No eligible ships.'
			}
			actions.push({id: `${buying ? 'buy' : 'sell'}-${resource}`, label, detail, reason, targetType, targets,
				action: {type: 'TRADE_SUPPLIES', payload: {resource, buying}}})
		}
	}

	for (const [id, label, type, item, targets] of [
		['repair', 'Repair Ship', 'REPAIR_HULL', items.hullRepair, ships.filter(({ship}) => ship.hp < ship.hpMax)],
		['heal', 'Heal Crewmate', 'HEAL_CREWMATE', items.crewHealing, crew.filter(({crewmate}) => crewmate.hp < crewmate.hpMax)],
	]) {
		const reason = caravan.gold < item.basePrice ? 'Not enough gold.' : targets.length ? null : 'No eligible targets.'
		actions.push({id, label, detail: `Up to ${item.repairAmount} HP (-${item.basePrice} gold)`, reason,
			targetType: id === 'repair' ? 'ship' : 'crew', targets, action: {type, payload: {}}})
	}
	return actions
}

const ShopTargetDialog = ({action, onSelect, onCancel}) => {
	const dialogRef = useRef(null)
	useLayoutEffect(() => {
		const dialog = dialogRef.current
		dialog.showModal()
		return () => {dialog.close()}
	}, [])

	return (
		<dialog ref={dialogRef} className='game-dialogue' aria-label={`Choose a target: ${action.label}`}
			onKeyDown={(event) => {
				if (event.key === 'Escape') {
					event.preventDefault()
					event.stopPropagation()
					onCancel()
				}
			}}
			onCancel={(event) => {
				event.preventDefault()
				event.stopPropagation()
				onCancel()
			}}
		>
			<section className='view game-popup'>
				<h2 className='section-title'>{action.label}</h2>
				<ul className='fleet-list'>
					{action.targets.map((target) => action.targetType === 'ship' ? (
						<ShipChoice key={target.shipIndex} ship={target.ship} shipIndex={target.shipIndex}
							onSelect={() => {onSelect(target)}}
						/>
					) : (
						<li key={`${target.shipIndex}-${target.crewIndex}`}>
							<button className='ship-card fleet-ship-button' type='button' onClick={() => {onSelect(target)}}>
								<strong>{crewLabel(target.crewmate, target.crewIndex)}</strong>
								<span>{shipLabel(target.ship, target.shipIndex)}</span>
								<span>{target.crewmate.hp} / {target.crewmate.hpMax} HP</span>
							</button>
						</li>
					))}
				</ul>
				<button className='game-button secondary-button' type='button' onClick={onCancel}>Cancel</button>
			</section>
		</dialog>
	)
}

const ShopManagement = ({game, dispatch, onClose}) => {
	const [selection, setSelection] = useState(null)
	const actions = getShopActions(game)
	const selected = actions.find((action) => action.id === selection)
	const shop = game.shop
	const ships = game.caravan.fleet.map((ship, shipIndex) => ({ship, shipIndex})).filter(({ship}) => ship.active)

	const run = (action, target = {}) => {
		const execute = () => {
			setSelection(null)
			const payload = {...action.action.payload}
			if (target.shipIndex !== undefined) payload.shipIndex = target.shipIndex
			if (target.crewIndex !== undefined) payload.crewIndex = target.crewIndex
			dispatch({...action.action, payload})
		}
		if (action.id === 'sell-crew') {
			confirmAction(`Sell ${crewLabel(target.crewmate, target.crewIndex)} from ${shipLabel(target.ship, target.shipIndex)}? This cannot be undone.`, execute)
		}
		else execute()
	}

	return (
		<>
			<header>
				<p className='eyebrow'>A welcome stop</p>
				<h2 className='section-title' id='encounter-description'>Supply dock</h2>
				<p className='muted'>Trade and prepare for the journey ahead.</p>
			</header>
			<p className='shop-resources'>
				Food: {game.caravan.food} | Fuel: {game.caravan.fuel} | Gold: {game.caravan.gold}
			</p>
			<section aria-labelledby='shop-actions-heading'>
				<h3 id='shop-actions-heading'>Trades and services</h3>
				<ul className='shop-actions'>
					{actions.map((action) => (
						<li key={action.id}>
							<button className='ship-card fleet-ship-button' type='button' disabled={!!action.reason}
								onClick={() => {
									if (action.targetType) setSelection(action.id)
									else run(action)
								}}
							>
								<strong>{action.label}</strong>
								<span>{action.detail}</span>
								{action.reason && <span>{action.reason}</span>}
							</button>
						</li>
					))}
				</ul>
			</section>
			<section aria-labelledby='sell-ships-heading'>
				<h3 id='sell-ships-heading'>Sell ships</h3>
				<ul className='fleet-list'>
					{ships.map(({ship, shipIndex}) => {
						const reason = shop.shipSaleError(shipIndex)
						const sale = reason ? null : shop.previewShipSale(shipIndex)
						return (
							<li key={shipIndex}>
								<article className='ship-card'>
									<h4>{shipLabel(ship, shipIndex)}</h4>
									<p>{ship.hp} / {ship.hpMax} hull HP &middot; {ship.activeCrew.length} / {ship.maxCrew} crew &middot; {ship.cannons} / {ship.maxCannons} cannons</p>
									<button className='game-button secondary-button manage-ship-button' type='button' disabled={!!reason}
										onClick={() => {
											confirmAction(shipSaleConfirmation(game, shipIndex, sale), () => {
												dispatch({type: 'SELL_SHIP', payload: {shipIndex}})
											})
										}}
									>
										Sell ship{sale ? ` (+${sale.price} gold)` : ''}
									</button>
									{reason && <p>{reason}</p>}
								</article>
							</li>
						)
					})}
				</ul>
			</section>
			<footer className='dialogue-footer'>
				<span className='muted' role='status'>{game.message}</span>
				<button className='game-button' type='button' onClick={onClose}>Close</button>
			</footer>
			{selected && <ShopTargetDialog action={selected} onSelect={(target) => {run(selected, target)}} onCancel={() => {setSelection(null)}} />}
		</>
	)
}

export default ShopManagement
