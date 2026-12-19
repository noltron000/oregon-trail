import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import Game from './components/Game.jsx'
import TitleScreen from './components/TitleScreen.jsx'
import './styles.css'

const App = () => {
	const [playing, setPlaying] = useState(false)
	return playing ? <Game /> : <TitleScreen onStart={() => setPlaying(true)} />
}

createRoot(document.getElementById('root')).render(<App />)
