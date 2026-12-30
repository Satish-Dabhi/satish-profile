import { defineConfig } from 'vite';
import path from 'path';
import react from '@vitejs/plugin-react-swc';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { pages } from './scripts/pages';

export default defineConfig({
  base: '/satish-profile/',
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        {
          src: 'dist/index.html',
          dest: '.', // this copies index.html → dist/404.html
          rename: '404.html',
        },
      ],
      watch: {
        reloadPageOnChange: true, // ✅ fixed typo here
      },
    }),
    pages(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
