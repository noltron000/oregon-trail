import {useLayoutEffect, useRef, useState} from 'react'
import items from '../data/items.json' with {type: 'json'}
import CrewManagement from './CrewManagement.jsx'
import {confirmAction, shipLabel} from './gameUi.mjs'
import TransferChoices from './TransferChoices.jsx'

const ShipDialog = ({name, onClose, closeButtonRef, children}) => {
	const dialogRef = useRef(null)

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		dialog.showModal()
		return () => {dialog.close()}
	}, [])

	return (
		<dialog ref={dialogRef} className='game-dialogue ship-dialogue' aria-label={`Manage ${name}`} onClose={onClose}
			onCancel={(event) => {event.stopPropagation()}}
			onKeyDown={(event) => {
				if (event.key === 'Escape') {
					event.preventDefault()
					event.stopPropagation()
					dialogRef.current.close()
				}
			}}
		>
			<div className='view game-popup'>
				<div className='ship-dialogue-heading'>
					<h2 className='section-title'>{name}</h2>
					<button ref={closeButtonRef} className='game-button secondary-button' type='button' onClick={() => {dialogRef.current.close()}}>Close</button>
				</div>
				{children}
			</div>
		</dialog>
	)
}

const ShipActions = ({game, shipIndex, onTransfer, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]
	const name = shipLabel(ship, shipIndex)
	const gold = game.caravan.gold
	const atShop = game.encounter?.type === 'SHOP'
	const cannonSellPrice = Math.round(items.cannons.basePrice * items.cannons.sellRate)

	return (
		<div className='ship-actions action-row'>
			{atShop && (
				<>
					<button className='game-button secondary-button' type='button'
						disabled={ship.hp >= ship.hpMax || gold < items.hullRepair.basePrice}
						aria-label={`Repair up to ${items.hullRepair.repairAmount} hull HP (-${items.hullRepair.basePrice} Gold) for ${name}`}
						onClick={() => {runAction({type: 'REPAIR_HULL', payload: {shipIndex}})}}
					>
						Repair up to {items.hullRepair.repairAmount} hull HP (-{items.hullRepair.basePrice} Gold)
					</button>
					<button className='game-button secondary-button' type='button'
						disabled={gold < items.cannons.basePrice || ship.cannons + items.cannons.buyAmount > ship.maxCannons}
						aria-label={`Buy ${items.cannons.buyAmount} cannon (-${items.cannons.basePrice} Gold) for ${name}`}
						onClick={() => {runAction({type: 'TRADE_SUPPLIES', payload: {resource: 'cannons', buying: true, shipIndex}})}}
					>
						Buy {items.cannons.buyAmount} cannon (-{items.cannons.basePrice} Gold)
					</button>
					<button className='game-button secondary-button' type='button' disabled={ship.cannons < items.cannons.sellAmount}
						aria-label={`Sell ${items.cannons.sellAmount} cannon (+${cannonSellPrice} Gold) from ${name}`}
						onClick={() => {runAction({type: 'TRADE_SUPPLIES', payload: {resource: 'cannons', buying: false, shipIndex}})}}
					>
						Sell {items.cannons.sellAmount} cannon (+{cannonSellPrice} Gold)
					</button>
					<button className='game-button secondary-button' type='button'
						disabled={gold < items.crew.basePrice || ship.activeCrew.length >= ship.maxCrew}
						aria-label={`Hire crewmate (-${items.crew.basePrice} Gold) for ${name}`}
						onClick={() => {runAction({type: 'TRADE_SUPPLIES', payload: {resource: 'crew', buying: true, shipIndex}})}}
					>
						Hire crewmate (-{items.crew.basePrice} Gold)
					</button>
				</>
			)}
			<button className='game-button secondary-button' type='button' disabled={ship.cannons < 1}
				aria-label={`Move cannon from ${name}`}
				onClick={() => {onTransfer('cannon')}}
			>
				Move cannon
			</button>
		</div>
	)
}

const ShipDisposal = ({game, shipIndex, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]
	const name = shipLabel(ship, shipIndex)
	const atShop = game.encounter?.type === 'SHOP'
	const canPriceShip = Number.isFinite(ship.basePrice) && ship.basePrice > 0 &&
		Number.isFinite(ship.sellRate) && ship.sellRate > 0 && ship.sellRate <= 1
	const shipPrice = canPriceShip ? Math.round(ship.basePrice * ship.sellRate) : null

	return (
		<>
			<div className='action-row ship-disposal'>
				<button className='game-button danger-button' type='button' disabled={ship.activeCrew.length !== 0}
					aria-label={`Abandon ship ${name}`}
					onClick={() => {
						confirmAction(`Abandon ${name}? The ship and its ${ship.cannons} cannons will be lost.`, () => {
							runAction({type: 'ABANDON_SHIP', payload: {shipIndex}})
						})
					}}
				>
					Abandon ship
				</button>
				{atShop && (
					<button className='game-button secondary-button' type='button' disabled={ship.activeCrew.length !== 0 || !canPriceShip}
						aria-label={`Sell ship${shipPrice !== null ? ` (+${shipPrice} Gold)` : ' (no sale price)'} ${name}`}
						onClick={() => {
							confirmAction(`Sell ${name} for ${shipPrice} gold? Its ${ship.cannons} cannons will go with it.`, () => {
								runAction({type: 'SELL_SHIP', payload: {shipIndex}})
							})
						}}
					>
						Sell ship{shipPrice !== null ? ` (+${shipPrice} Gold)` : ' (no sale price)'}
					</button>
				)}
			</div>
			<p className='helper-text'>Only ships without active crew can be abandoned or sold.</p>
		</>
	)
}

const ShipManagement = ({game, dispatch, shipIndex, onClose, onShipRemoved}) => {
	const [transfer, setTransfer] = useState(null)
	const closeButtonRef = useRef(null)
	const ship = game.caravan.fleet[shipIndex]
	const atShop = game.encounter?.type === 'SHOP'

	const runAction = (action) => {
		setTransfer(null)
		if (action.type === 'MOVE_CREW' || action.type === 'MOVE_CANNON' || action.type === 'ABANDON_CREW' ||
			(action.type === 'TRADE_SUPPLIES' && action.payload.resource === 'crew' && !action.payload.buying)) {
			closeButtonRef.current?.focus()
		}
		if (action.type === 'ABANDON_SHIP' || action.type === 'SELL_SHIP') onShipRemoved()
		dispatch(action)
	}

	const startTransfer = (type, crewIndex) => {setTransfer({game, type, crewIndex})}
	const cancelTransfer = () => {
		closeButtonRef.current?.focus()
		setTransfer(null)
	}

	return (
		<ShipDialog name={shipLabel(ship, shipIndex)} closeButtonRef={closeButtonRef} onClose={onClose}>
			<p className='muted'>{ship.hp} / {ship.hpMax} hull HP &middot; {ship.activeCrew.length} / {ship.maxCrew} crew &middot; {ship.cannons} / {ship.maxCannons} cannons</p>
			{atShop && <p className='muted'>Gold: {game.caravan.gold}</p>}
			<ShipActions game={game} shipIndex={shipIndex} onTransfer={startTransfer} runAction={runAction} />
			<TransferChoices game={game} shipIndex={shipIndex} type='cannon'
				transfer={transfer} onMove={runAction} onCancel={cancelTransfer}
			/>
			<CrewManagement game={game} shipIndex={shipIndex} transfer={transfer}
				onTransfer={startTransfer} onCancelTransfer={cancelTransfer} runAction={runAction}
			/>
			<ShipDisposal game={game} shipIndex={shipIndex} runAction={runAction} />
			<p className='muted helper-text' role='status'>{game.message}</p>
		</ShipDialog>
	)
}

export default ShipManagement
