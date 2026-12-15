import React from 'react'
import { createRoot } from 'react-dom/client'
import Main from './components/main.js'

import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import reducers from './reducers/index.js'

const store = configureStore({ reducer: reducers })

const App = () => {
	return (
		<Provider store={ store }>
			<Main/>
		</Provider>
	)
}

export default App

createRoot(document.getElementById('root')).render(<App/>)
