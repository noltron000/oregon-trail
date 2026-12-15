// important items
import React, { useState } from 'react'

// get components
import TitleScreen from './title-screen.js'
import Game from './game.js'

// set up stack navigation
const screens = {
	TitleScreen, // root of stack
	Game, // game stacks on title screen
}

const Main = () => {
	const [screen, setScreen] = useState('TitleScreen')
	const Screen = screens[screen]
	return <Screen navigation={{ navigate: setScreen }}/>
}

export default Main
