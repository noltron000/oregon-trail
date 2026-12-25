import items from '../data/items.json' with {type: 'json'}
import {confirmAction, crewLabel, shipLabel} from './gameUi.mjs'
import TransferChoices from './TransferChoices.jsx'

const CrewCard = ({game, shipIndex, crewIndex, transfer, onTransfer, onCancelTransfer, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]
	const crewmate = ship.crew[crewIndex]
	const name = shipLabel(ship, shipIndex)
	const person = crewLabel(crewmate, crewIndex)
	const atShop = game.encounter?.type === 'SHOP'
	const sellPrice = Math.round(items.crew.basePrice * items.crew.sellRate)

	return (
		<div className='crew-card'>
			<div className='crew-heading'><strong>{person}</strong><span>{crewmate.hp} / {crewmate.hpMax} HP</span></div>
			<div className='action-row'>
				<button className='game-button secondary-button' type='button'
					aria-label={`Move ${person} from ${name}`}
					onClick={() => {onTransfer('crew', crewIndex)}}
				>
					Move
				</button>
				{atShop && (
					<>
						<button className='game-button secondary-button' type='button'
							disabled={crewmate.hp >= crewmate.hpMax || game.caravan.gold < items.crewHealing.basePrice}
							aria-label={`Heal up to ${items.crewHealing.repairAmount} HP (-${items.crewHealing.basePrice} Gold) for ${person} on ${name}`}
							onClick={() => {runAction({type: 'HEAL_CREWMATE', payload: {shipIndex, crewIndex}})}}
						>
							Heal up to {items.crewHealing.repairAmount} HP (-{items.crewHealing.basePrice} Gold)
						</button>
						<button className='game-button secondary-button' type='button'
							aria-label={`Sell (+${sellPrice} Gold) ${person} from ${name}`}
							onClick={() => {
								confirmAction(`Sell ${person} from ${name}? This cannot be undone.`, () => {
									runAction({type: 'TRADE_SUPPLIES', payload: {resource: 'crew', buying: false, shipIndex, crewIndex}})
								})
							}}
						>
							Sell (+{sellPrice} Gold)
						</button>
					</>
				)}
				<button className='game-button danger-button' type='button'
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
			</div>
			<TransferChoices game={game} shipIndex={shipIndex} crewIndex={crewIndex} type='crew'
				transfer={transfer} onMove={runAction} onCancel={onCancelTransfer}
			/>
		</div>
	)
}

const CrewManagement = ({game, shipIndex, transfer, onTransfer, onCancelTransfer, runAction}) => {
	const ship = game.caravan.fleet[shipIndex]

	return (
		<section className='crew-list' aria-label={`Crew of ${shipLabel(ship, shipIndex)}`}>
			<h4>Crew</h4>
			{ship.activeCrew.length === 0 && <p>No active crew. This ship needs crew before sailing.</p>}
			{ship.crew.map((crewmate, crewIndex) => crewmate.active && (
				<CrewCard key={crewIndex} game={game} shipIndex={shipIndex} crewIndex={crewIndex}
					transfer={transfer} onTransfer={onTransfer} onCancelTransfer={onCancelTransfer} runAction={runAction}
				/>
			))}
		</section>
	)
}

export default CrewManagement
