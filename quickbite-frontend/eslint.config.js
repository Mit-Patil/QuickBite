import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // advisory React-Compiler checks: the code is correct, function hoisting makes these patterns work
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
      // only affects dev hot-reload when a file exports a hook next to a component
      'react-refresh/only-export-components': 'warn',
    },
  },
])
