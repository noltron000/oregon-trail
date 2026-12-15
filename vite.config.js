import { defineConfig, transformWithOxc } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
	base: './',
	plugins: [
		{
			name: 'jsx-in-js',
			enforce: 'pre',
			transform(code, id) {
				if (id.endsWith('.js') && !id.includes('/node_modules/')) {
					return transformWithOxc(code, id, { lang: 'jsx' })
				}
			},
		},
		react(),
	],
	resolve: {
		alias: {
			'react-native': 'react-native-web',
		},
	},
	optimizeDeps: {
		entries: ['index.html'],
		rolldownOptions: {
			moduleTypes: {
				'.js': 'jsx',
			},
		},
	},
})
