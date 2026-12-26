import {useLayoutEffect, useRef, useState} from 'react'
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
			<section className='view game-popup'>
				<header className='ship-dialogue-heading'>
					<h2 className='section-title'>{name}</h2>
					<button ref={closeButtonRef} className='game-button secondary-button' type='button' onClick={() => {dialogRef.current.close()}}>Close</button>
				</header>
				{children}
			</section>
		</dialog>
	)
}

const ShipActions = ({game, shipIndex, onTransfer}) => {
	const ship = game.caravan.fleet[shipIndex]
	const name = shipLabel(ship, shipIndex)

	return (
		<p className='ship-actions action-row'>
			<button className='game-button secondary-button' type='button' disabled={ship.cannons < 1}
				aria-label={`Move cannon from ${name}`}
				onClick={() => {onTransfer('cannon')}}
			>
				Move cannon
			</button>
		</p>
	)
}

const ShipDisposal = ({game, shipIndex, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]
	const name = shipLabel(ship, shipIndex)
	const {crewMoves, cannonMoves, remainingCrew, remainingCannons} = game.caravan.vacateShip(ship)
	const cannotAbandon = remainingCrew.length > 0 && remainingCrew.length >= game.caravan.activePartyMembers.length
	const movedCannons = cannonMoves.reduce((total, move) => total + move.amount, 0)

	return (
		<>
			<p className='action-row ship-disposal'>
				<button className='game-button danger-button' type='button' disabled={cannotAbandon}
					aria-label={`Abandon ship ${name}`}
					onClick={() => {
						const message = `Abandon ${name}? ${crewMoves.length} crew and ${movedCannons} cannons will move. ` +
							`${remainingCrew.length} crew and ${remainingCannons} cannons will be left behind.`
						confirmAction(message, () => {
							runAction({type: 'ABANDON_SHIP', payload: {shipIndex}})
						})
					}}
				>
					Abandon ship
				</button>
			</p>
			<p className='helper-text'>{cannotAbandon ? 'Cannot abandon the last active crewmate.' : 'Crew and cannons will move where space permits.'}</p>
		</>
	)
}

const ShipManagement = ({game, dispatch, shipIndex, onClose, onShipRemoved}) => {
	const [transfer, setTransfer] = useState(null)
	const closeButtonRef = useRef(null)
	const ship = game.caravan.fleet[shipIndex]

	const runAction = (action) => {
		setTransfer(null)
		if (action.type === 'MOVE_CREW' || action.type === 'MOVE_CANNON' || action.type === 'ABANDON_CREW') {
			closeButtonRef.current?.focus()
		}
		if (action.type === 'ABANDON_SHIP') onShipRemoved()
		dispatch(action)
	}

	const startTransfer = (type, crewIndex) => {setTransfer({game, type, crewIndex})}
	const cancelTransfer = () => {
		setTransfer(null)
	}

	return (
		<ShipDialog name={shipLabel(ship, shipIndex)} closeButtonRef={closeButtonRef} onClose={onClose}>
			<p className='muted'>{ship.hp} / {ship.maxHp} hull HP &middot; {ship.activeCrew.length} / {ship.maxCrew} crew &middot; {ship.cannons} / {ship.maxCannons} cannons</p>
			<ShipActions game={game} shipIndex={shipIndex} onTransfer={startTransfer} />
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
