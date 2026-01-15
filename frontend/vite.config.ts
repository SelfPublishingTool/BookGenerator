import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // make editor source available as an alias for import convenience
      '@editor': path.resolve(__dirname, '../editor/src'),
    },
  },
  server: {
    fs: {
      // allow serving files from the monorepo root and editor source
      allow: [path.resolve(__dirname, '..'), path.resolve(__dirname, '../editor/src')],
    },
  },
});
