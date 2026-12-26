import {confirmAction, crewLabel, shipLabel} from './gameUi.mjs'
import TransferChoices from './TransferChoices.jsx'

const CrewCard = ({game, shipIndex, crewIndex, transfer, onTransfer, onCancelTransfer, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]
	const crewmate = ship.crew[crewIndex]
	const name = shipLabel(ship, shipIndex)
	const person = crewLabel(crewmate, crewIndex)

	return (
		<li className='crew-card'>
			<header className='crew-heading'>
				<strong>{person}</strong>
				<span>{crewmate.hp} / {crewmate.maxHp} HP</span>
			</header>
			<p className='action-row'>
				<button className='game-button secondary-button' type='button'
					aria-label={`Move ${person} from ${name}`}
					onClick={() => {onTransfer('crew', crewIndex)}}
				>
					Move
				</button>
				<button className='game-button danger-button' type='button' disabled={game.caravan.activePartyMembers.length <= 1}
					aria-label={`Abandon ${person} from ${name}`}
					onClick={() => {
						const warning = ship.activeCrew.length === 1 ? ' The ship will need crew before sailing.' : ''
						confirmAction(`Abandon ${person} from ${name}? This cannot be undone.${warning}`, () => {
							runAction({type: 'ABANDON_CREW', payload: {shipIndex, crewIndex}})
						})
					}}
				>
					Abandon
				</button>
			</p>
			<TransferChoices game={game} shipIndex={shipIndex} crewIndex={crewIndex} type='crew'
				transfer={transfer} onMove={runAction} onCancel={onCancelTransfer}
			/>
		</li>
	)
}

const CrewManagement = ({game, shipIndex, transfer, onTransfer, onCancelTransfer, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]

	return (
		<section className='crew-list' aria-label={`Crew of ${shipLabel(ship, shipIndex)}`}>
			<h3>Crew</h3>
			{ship.activeCrew.length === 0 && <p>No active crew. This ship needs crew before sailing.</p>}
			<ul className='crew-members'>
				{ship.crew.map((crewmate, crewIndex) => crewmate.active && (
					<CrewCard key={crewIndex} game={game} shipIndex={shipIndex} crewIndex={crewIndex}
						transfer={transfer} onTransfer={onTransfer} onCancelTransfer={onCancelTransfer} runAction={runAction}
					/>
				))}
			</ul>
		</section>
	)
}

export default CrewManagement
