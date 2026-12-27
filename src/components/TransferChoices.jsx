import {useLayoutEffect, useRef} from 'react'
import {crewLabel, shipLabel} from './gameUi.mjs'
import ShipChoice from './ShipChoice.jsx'

const TransferDialog = ({game, shipIndex, type, crewIndex, onMove, onCancel}) => {
	const dialogRef = useRef(null)
	const fleet = game.caravan.fleet
	const source = fleet[shipIndex]
	const targets = fleet.map((ship, index) => ({ship, index})).filter(({ship, index}) => (
		ship.active && index !== shipIndex && (type === 'crew'
			? ship.activeCrew.length < ship.maxCrew
			: ship.cannons < ship.maxCannons)
	))
	const subject = type === 'crew' ? crewLabel(source.crew[crewIndex], crewIndex) : 'a cannon'

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		dialog.showModal()
		return () => {dialog.close()}
	}, [])

	return (
		<dialog ref={dialogRef} className='game-dialogue' aria-label={`Choose a destination for ${subject} from ${shipLabel(source, shipIndex)}`}
			onKeyDown={(event) => {
				if (event.key === 'Escape') event.stopPropagation()
			}}
			onCancel={(event) => {
				event.preventDefault()
				event.stopPropagation()
				onCancel()
			}}
		>
			<section className='view game-popup'>
				<h2 className='section-title'>Choose a destination</h2>
				{targets.length === 0 && <p>No other active ships have {type === 'crew' ? 'crew' : 'cannon'} space.</p>}
				<ul className='fleet-list'>
					{targets.map(({ship, index}) => (
						<ShipChoice key={index} ship={ship} shipIndex={index}
							onSelect={() => {
								const payload = {shipIndex, targetShipIndex: index}
								if (type === 'crew') payload.crewIndex = crewIndex
								onMove({type: type === 'crew' ? 'MOVE_CREW' : 'MOVE_CANNON', payload})
							}}
						/>
					))}
				</ul>
				<button className='game-button secondary-button' type='button' onClick={onCancel}>Cancel</button>
			</section>
		</dialog>
	)
}

const TransferChoices = ({transfer, ...props}) => {
	if (!transfer || transfer.game !== props.game || transfer.type !== props.type || transfer.crewIndex !== props.crewIndex) return null
	return <TransferDialog {...props} />
}

export default TransferChoices
