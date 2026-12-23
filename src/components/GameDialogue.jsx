import {Fragment, useLayoutEffect, useRef} from 'react'
import items from '../game/items.json' with {type: 'json'}

const GameDialogue = ({game, dispatch}) => {
	const dialogRef = useRef(null)
	const ship = game.skyship
	const modalVisible = game.status === null && game.encounter !== null
	const resolveAttack = (choice) => {
		dispatch({
			type: 'RESOLVE_ENCOUNTER',
			payload: {choice, roll: Math.random()},
		})
	}

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (modalVisible && !dialog.open) {
			dialog.showModal()
		} else if (!modalVisible && dialog.open) {
			dialog.close()
		}
	}, [modalVisible])

	return (
		<dialog
			ref={dialogRef}
			className='game-dialogue'
			aria-labelledby='store-description'
			onCancel={(event) => {
				event.preventDefault()
			}}
		>
			<div className='view game-popup'>
				<span
					className='text'
					id='store-description'
				>
					{game.encounter?.text}
					{game.encounter?.type === 'ATTACK' && (
						<> Enemy firepower: {game.encounter.firepower}.</>
					)}
				</span>
				{game.encounter?.type === 'ATTACK' ? (
					<>
						<button
							className='game-button'
							type='button'
							onClick={() => {
								resolveAttack('fight')
							}}
						>
							Fight
						</button>
						<button
							className='game-button'
							type='button'
							onClick={() => {
								resolveAttack('runaway')
							}}
						>
							Run away
						</button>
					</>
				) : (
					<>
						<span className='text'>
							Crew: {ship.crew} | Food: {ship.food} | Fuel: {ship.fuel} | Gold: {ship.gold}
							{' | '}Cargo: {ship.weight.toLocaleString()} / {ship.maxWeight.toLocaleString()} lbs
						</span>
						{Object.entries(items).filter(([, item]) => item.buyAmount && item.sellAmount).map(([resource, item]) => {
							const buyPrice = item.basePrice
							const sellPrice = Math.round(item.basePrice * item.sellRate)
							return (
								<Fragment key={resource}>
									<button
										className='game-button'
										type='button'
										disabled={ship.gold < buyPrice}
										onClick={() => {
											dispatch({
												type: 'BUY_SUPPLIES',
												payload: resource,
											})
										}}
									>
										Buy {item.label} (-{buyPrice} Gold; +{item.buyAmount} {item.label})
									</button>
									<button
										className='game-button'
										type='button'
										disabled={ship[resource] < item.sellAmount}
										onClick={() => {
											dispatch({
												type: 'SELL_SUPPLIES',
												payload: resource,
											})
										}}
									>
										Sell {item.label} (+{sellPrice} Gold; -{item.sellAmount} {item.label})
									</button>
								</Fragment>
							)
						})}
					</>
				)}
				<span
					className='text'
					role='status'
				>
					{game.message}
				</span>

				{game.encounter?.type !== 'ATTACK' && (
					<div className='view game-control'>
						<button
							className='game-button'
							type='button'
							onClick={() => {dispatch({type: 'HIDE_MODAL'})}}
						>
							{game.encounter?.type === 'SHOP' ? 'Leave shop' : 'Leave dock'}
						</button>
					</div>
				)}
			</div>
		</dialog>
	)
}

export default GameDialogue
