import { combineReducers } from '@reduxjs/toolkit'
import gameReducer from './gameReducer.mjs'

const reducers = combineReducers({
	game: gameReducer
})

export default reducers
