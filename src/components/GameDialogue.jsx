// important items
import {useLayoutEffect, useRef} from 'react'
import {connect} from 'react-redux'

// functions etc
import {
	buySupplies,
	sellSupplies,
	hideModal,
	resolveEncounter,
} from '../actions/index.mjs'
import {market} from '../game/configuration.mjs'

// the primary object in the app
const GameDialogue = (props) => {
	const dialogRef = useRef(null)

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (props.game.modalVisible && !dialog.open) {
			dialog.showModal()
		} else if (!props.game.modalVisible && dialog.open) {
			dialog.close()
		}
	})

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
				{props.game.encounter?.type === 'ATTACK' ? (
					<>
						<span
							className='text'
							id='store-description'
						>
							{props.game.encounter.text} Enemy firepower:{' '}
							{props.game.encounter.firepower}.
						</span>
						<div
							className='view'
							style={styles.buttonView}
						>
							<button
								className='game-button'
								type='button'
								onClick={() => props.resolveEncounter('fight')}
							>
								Fight
							</button>
							<button
								className='game-button'
								type='button'
								onClick={() => props.resolveEncounter('runaway')}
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
							{props.game.encounter?.text ||
								`You reached a supply dock. Trade provisions for ${props.game.name}.`}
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
									disabled={props.game.gold < item.price}
									onClick={() => {
										props.buySupplies(resource)
									}}
								>
									Buy {item.label} (-{item.price} Gold; +{item.buyAmount} {item.label})
								</button>
								<button
									className='game-button'
									type='button'
									disabled={props.game[resource] < item.sellAmount}
									onClick={() => {
										props.sellSupplies(resource)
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
					{props.game.message}
				</span>

				{props.game.encounter?.type !== 'ATTACK' && (
					<div
						className='view'
						style={styles.buttonView}
					>
						<button
							className='game-button'
							type='button'
							onClick={() => {
								props.hideModal()
							}}
						>
							{props.game.encounter?.type === 'SHOP' ? 'Leave shop' : 'Leave dock'}
						</button>
					</div>
				)}
			</div>
		</dialog>
	)
}

const mapStateToProps = (state) => {
	return {game: state.game}
}

const mapDispatchToProps = () => {
	return {
		buySupplies,
		sellSupplies,
		hideModal,
		resolveEncounter,
	}
}

const ConnectedGameDialogue = connect(mapStateToProps, mapDispatchToProps())(GameDialogue)

// TODO: move to external stylesheet
const styles = {
	container: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#fff',
	},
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
	statHUD: {
		position: 'absolute',
	},
}

export default ConnectedGameDialogue
