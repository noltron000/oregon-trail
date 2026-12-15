import {useLayoutEffect, useRef} from 'react'
import {market} from '../game/configuration.mjs'

const GameDialogue = ({game, dispatch}) => {
	const dialogRef = useRef(null)
	const resolveAttack = (choice) => {
		dispatch({
			type: 'RESOLVE_ENCOUNTER',
			payload: {choice, roll: Math.random()},
		})
	}

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (game.modalVisible && !dialog.open) {
			dialog.showModal()
		} else if (!game.modalVisible && dialog.open) {
			dialog.close()
		}
	}, [game.modalVisible])

	return (
		<dialog
			ref={dialogRef}
			className='game-dialogue'
			aria-labelledby='store-description'
			onCancel={(event) => {
				event.preventDefault()
			}}
		>
			<div
				className='view'
				style={styles.popup}
			>
				{game.encounter?.type === 'ATTACK' ? (
					<>
						<span
							className='text'
							id='store-description'
						>
							{game.encounter.text} Enemy firepower:{' '}
							{game.encounter.firepower}.
						</span>
						<div
							className='view'
							style={styles.buttonView}
						>
							<button
								className='game-button'
								type='button'
								onClick={() => resolveAttack('fight')}
							>
								Fight
							</button>
							<button
								className='game-button'
								type='button'
								onClick={() => resolveAttack('runaway')}
							>
								Run away
							</button>
						</div>
					</>
				) : (
					<>
						<span
							className='text'
							id='store-description'
						>
							{							game.encounter?.text ||
							`You reached a supply dock. Trade provisions for ${game.name}.`}
						</span>
						{Object.entries(market).map(([resource, item]) => (
							<div
								key={resource}
								className='view'
								style={styles.buttonView}
							>
								<button
									className='game-button'
									type='button'
									disabled={game.gold < item.price}
									onClick={() => {
										dispatch({
											type: 'BUY_SUPPLIES',
											payload: resource,
										})
									}}
								>
									Buy {item.label} (-{item.price} Gold; +{item.buyAmount} {item.label})
								</button>
								<button
									className='game-button'
									type='button'
									disabled={game[resource] < item.sellAmount}
									onClick={() => {
										dispatch({
											type: 'SELL_SUPPLIES',
											payload: resource,
										})
									}}
								>
									Sell {item.label} (+{item.price} Gold; -{item.sellAmount} {item.label})
								</button>
							</div>
						))}
					</>
				)}
				<span
					className='text'
					role='status'
				>
					{game.message}
				</span>

				{game.encounter?.type !== 'ATTACK' && (
					<div
						className='view'
						style={styles.buttonView}
					>
						<button
							className='game-button'
							type='button'
							onClick={() => {
								dispatch({type: 'HIDE_MODAL'})
							}}
						>
							{game.encounter?.type === 'SHOP' ? 'Leave shop' : 'Leave dock'}
						</button>
					</div>
				)}
			</div>
		</dialog>
	)
}

// TODO: move to external stylesheet
const styles = {
	popup: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#000C',
	},
	buttonView: {
		marginTop: 10,
		width: 200,
	},
}

export default GameDialogue
