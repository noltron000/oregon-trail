import {useLayoutEffect, useRef} from 'react'
import ShopManagement from './ShopManagement.jsx'

const GameDialogue = ({game, dispatch, shopVisible, onCloseShop}) => {
	const dialogRef = useRef(null)
	const modalVisible = game.status === null && game.encounter !== null &&
		(game.encounter.type !== 'SHOP' || shopVisible)
	const enemy = game.encounter?.type === 'ATTACK' ? game.encounter.enemy : null

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (modalVisible && !dialog.open) {
			dialog.showModal()
		}
		else if (!modalVisible && dialog.open) {
			dialog.close()
		}
	}, [modalVisible])

	return (
		<dialog
			ref={dialogRef}
			className='game-dialogue'
			aria-labelledby='encounter-description'
			onKeyDown={(event) => {
				if (event.key === 'Escape' && game.encounter?.type === 'SHOP') {
					event.preventDefault()
					event.stopPropagation()
					onCloseShop()
				}
			}}
			onCancel={(event) => {
				event.preventDefault()
				if (game.encounter?.type === 'SHOP') onCloseShop()
			}}
		>
			<section className='view game-popup'>
				{game.encounter?.type === 'SHOP' ? (
					<ShopManagement game={game} dispatch={dispatch} onClose={onCloseShop} />
				) : (
					<>
						<header>
							<p className='eyebrow'>Encounter</p>
							<h2 className='section-title' id='encounter-description'>Sky bandits</h2>
							<p className='muted'>Sky bandits are attacking the caravan.</p>
						</header>
						{enemy && (
							<>
								<section className='encounter-summary' aria-label='Fleet comparison'>
									<p><strong>Your fleet:</strong> {game.caravan.activeShips.length} ships, {game.caravan.activePartyMembers.length} crew, {game.caravan.activeShips.reduce((total, currentShip) => (total + currentShip.cannons), 0)} cannons.</p>
									<p><strong>Bandits:</strong> {enemy.activeShips.length} ships, {enemy.activePartyMembers.length} crew, {enemy.activeShips.reduce((total, currentShip) => (total + currentShip.cannons), 0)} cannons.</p>
								</section>
								<p className='muted'>Both fleets fire once, then surviving crews fight.</p>
							</>
						)}
						<footer className='dialogue-footer'>
							<button className='game-button' type='button'
								onClick={() => {dispatch({type: 'RESOLVE_ENCOUNTER'})}}
							>
								Fight
							</button>
						</footer>
					</>
				)}
			</section>
		</dialog>
	)
}

export default GameDialogue
