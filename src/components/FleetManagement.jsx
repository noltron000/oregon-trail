import {useId, useLayoutEffect, useRef, useState} from 'react'
import ShipManagement from './ShipManagement.jsx'
import ShipChoice from './ShipChoice.jsx'

const FleetManagement = ({game, dispatch}) => {
	const [open, setOpen] = useState(false)
	const [selectedShipIndex, setSelectedShipIndex] = useState(null)
	const headingId = useId()
	const dialogRef = useRef(null)
	const headingRef = useRef(null)
	const focusHeading = useRef(false)
	const enabled = game.status === null && (!game.encounter || game.encounter.type === 'SHOP')
	const fleet = game.caravan.fleet

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (open && enabled && !dialog.open) dialog.showModal()
		if ((!open || !enabled) && dialog.open) dialog.close()
	}, [open, enabled])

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
		<section className='fleet-management panel' aria-label='Your fleet'>
			<header className='panel-heading'>
				<h2 className='section-title'>Your fleet</h2>
				<span className='muted'>{game.caravan.activeShips.length} active ships</span>
			</header>
			<button className='game-button secondary-button' type='button' disabled={!enabled} onClick={() => {setOpen(true)}}>
				Manage fleet
			</button>
			<dialog ref={dialogRef} className='game-dialogue' aria-labelledby={headingId}
				onKeyDown={(event) => {
					if (event.key === 'Escape') {
						event.preventDefault()
						event.stopPropagation()
						setOpen(false)
					}
				}}
				onCancel={(event) => {
					event.preventDefault()
					event.stopPropagation()
					setOpen(false)
				}}
			>
				<section className='view game-popup'>
					<header className='ship-dialogue-heading'>
						<h2 ref={headingRef} id={headingId} className='section-title' tabIndex={-1}>Manage your fleet</h2>
						<button className='game-button secondary-button' type='button' onClick={() => {setOpen(false)}}>
							Close
						</button>
					</header>
					{fleet.length === 0 && <p className='muted'>No ships available.</p>}
					<ul className='fleet-list'>
						{fleet.map((ship, index) => (
							<ShipChoice key={index} ship={ship} shipIndex={index} disabled={!enabled || !ship.active}
								onSelect={() => {setSelectedShipIndex(index)}}
							/>
						))}
					</ul>
					{enabled && selectedShipIndex !== null && fleet[selectedShipIndex]?.active && (
						<ShipManagement game={game} dispatch={dispatch} shipIndex={selectedShipIndex}
							onClose={() => {setSelectedShipIndex(null)}}
							onShipRemoved={removeShip}
						/>
					)}
				</section>
			</dialog>
		</section>
	)
}

export default FleetManagement
