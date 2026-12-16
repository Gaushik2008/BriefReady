import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import deployment from './vercel.json';

const headers = Object.fromEntries(deployment.headers[0].headers.map(({ key, value }) => [key, value]));

export default defineConfig({
  plugins: [react()],
  preview: { headers },
  build: {
    rollupOptions: {
      input: {
        main: './index.html',
        demo: './demo.html',
      },
    },
  },
});
