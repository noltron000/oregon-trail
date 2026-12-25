import {crewLabel, shipLabel} from './gameUi.mjs'

const TransferChoices = ({game, shipIndex, type, crewIndex, transfer, onMove, onCancel}) => {
	if (!transfer || transfer.game !== game || transfer.type !== type || transfer.crewIndex !== crewIndex) return null

	const fleet = game.caravan.fleet
	const source = fleet[shipIndex]
	const targets = fleet.map((ship, index) => ({ship, index})).filter(({ship, index}) => (
		ship.active && index !== shipIndex && (type === 'crew'
			? ship.activeCrew.length < ship.maxCrew
			: ship.cannons < ship.maxCannons)
	))
	const subject = type === 'crew' ? crewLabel(source.crew[crewIndex], crewIndex) : 'a cannon'

	return (
		<div className='transfer-choices' role='group' aria-label={`Choose a destination for ${subject} from ${shipLabel(source, shipIndex)}`}>
			<strong>Choose a destination</strong>
			{targets.length === 0 && <p>No other active ships have {type === 'crew' ? 'crew' : 'cannon'} space.</p>}
			<div className='action-row'>
				{targets.map(({ship, index}) => (
					<button className='game-button secondary-button' type='button' key={index}
						onClick={() => {
							const payload = {shipIndex, targetShipIndex: index}
							if (type === 'crew') payload.crewIndex = crewIndex
							onMove({type: type === 'crew' ? 'MOVE_CREW' : 'MOVE_CANNON', payload})
						}}
					>
						{shipLabel(ship, index)} ({type === 'crew'
							? `${ship.activeCrew.length}/${ship.maxCrew} crew`
							: `${ship.cannons}/${ship.maxCannons} cannons`})
					</button>
				))}
				<button className='game-button secondary-button' type='button' onClick={onCancel}>Cancel</button>
			</div>
		</div>
	)
}

export default TransferChoices
