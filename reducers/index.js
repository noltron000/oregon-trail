import { combineReducers } from '@reduxjs/toolkit'
import gameReducer from './game-reducer.js'

export default combineReducers({
	game: gameReducer
})
