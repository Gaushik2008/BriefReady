import react from 'eslint-plugin-react';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'test-results/**', 'playwright-report/**'] },
  {
    files: ['**/*.{js,jsx,mjs}'],
    plugins: { react },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } }, globals: globals.node },
    rules: {
      'no-debugger': 'error',
      'no-dupe-keys': 'error',
      'no-undef': 'error',
      'no-unreachable': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'react/jsx-uses-vars': 'error',
    },
  },
  { files: ['src/**/*.{js,jsx}', 'e2e/**/*.js'], languageOptions: { globals: globals.browser } },
];
