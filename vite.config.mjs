import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const config = defineConfig({
	base: './',
	plugins: [react()],
	optimizeDeps: {
		entries: ['index.html'],
	},
})

export default config
