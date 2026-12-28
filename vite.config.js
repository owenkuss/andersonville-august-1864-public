import { defineConfig } from 'vite'
export default defineConfig({
  optimizeDeps: { include: ['three', 'three/addons/utils/BufferGeometryUtils.js'] },
  build: {
    rollupOptions: { input: { walk: 'index.html', research: 'records.html', views: 'views.html' } },
  },
})
