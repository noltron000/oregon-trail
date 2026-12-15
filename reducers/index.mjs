import { combineReducers } from '@reduxjs/toolkit'
import gameReducer from './gameReducer.mjs'

export default combineReducers({
	game: gameReducer
})
