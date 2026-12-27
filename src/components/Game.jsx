import {useLayoutEffect, useState} from 'react'
import gameReducer, {createInitialState} from '../reducers/gameReducer.mjs'
import GameDialogue from './GameDialogue.jsx'
import FleetManagement from './FleetManagement.jsx'
import ShipStatus from './ShipStatus.jsx'
import VoyageControls from './VoyageControls.jsx'
import VoyageLog from './VoyageLog.jsx'
import {getCombatReport} from './gameUi.mjs'

const Game = () => {
	const [game, setGame] = useState(createInitialState)
	const [combatReport, setCombatReport] = useState(null)
	const [shopVisible, setShopVisible] = useState(false)
	const atShop = game.status === null && game.encounter?.type === 'SHOP'
	useLayoutEffect(() => {
		setShopVisible(atShop)
	}, [atShop, game.caravan.days])
	const dispatch = (action) => {
		const next = gameReducer(game, action)
		if (action.type === 'RESOLVE_ENCOUNTER') {
			setCombatReport(getCombatReport(game, next))
		}
		else if (action.type === 'ADVANCE_DAY' || action.type === 'RESET_GAME') {
			setCombatReport(null)
		}
		setGame(next)
	}
	return (
		<main className='game-screen voyage-screen'>
			<div className='dashboard'>
				<header className='voyage-header'>
					<hgroup>
						<p className='eyebrow'>A journey through the skies</p>
						<h1 className='game-title'>Skyship Trail</h1>
					</hgroup>
					<span className='header-day'>Expedition day {game.caravan.days}</span>
				</header>
				<section className='dashboard-grid' aria-label='Expedition overview'>
					<ShipStatus game={game} />
					<VoyageControls game={game} dispatch={dispatch} atShop={atShop} combatReport={combatReport}
						onOpenShop={() => {setShopVisible(true)}}
					/>
					<FleetManagement game={game} dispatch={dispatch} />
					<VoyageLog entries={game.log} />
				</section>
			</div>
			<GameDialogue game={game} dispatch={dispatch} shopVisible={shopVisible} onCloseShop={() => {setShopVisible(false)}} />
		</main>
	)
}

export default Game
