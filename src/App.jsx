import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import Game from './components/Game.jsx'
import TitleScreen from './components/TitleScreen.jsx'
import './styles.css'

const App = () => {
	const [playing, setPlaying] = useState(false)
	if (playing) return <Game />
	else return <TitleScreen onStart={() => {setPlaying(true)}} />
}

createRoot(document.getElementById('root')).render(<App />)
