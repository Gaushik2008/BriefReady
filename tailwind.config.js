export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { paper: '#F8FAFC', ink: '#0F172A', accent: '#2563EB', ok: '#15803D', warn: '#C2410C', bad: '#B91C1C' },
      fontFamily: { serif: ['Georgia', '"Iowan Old Style"', 'Charter', 'serif'] },
    },
  },
  plugins: [],
};
