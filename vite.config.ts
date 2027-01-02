import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

// Vite 构建配置
// base 适配子路径部署（如 https://stevenk.cn/scribblenauts-unlimited/）
export default defineConfig({
  base: '/scribblenauts-unlimited/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // 制图中间文件仍供 process-sprite.js 使用，发布时只复制运行资源。
  build: { copyPublicDir: false },
  plugins: [{
    name: 'runtime-assets',
    apply: 'build',
    writeBundle({ dir }) {
      cpSync(fileURLToPath(new URL('./public', import.meta.url)), resolve(dir!), {
        recursive: true,
        filter: path => !path.endsWith('_strip.png') && !path.endsWith('/.DS_Store'),
      });
    },
  }],
  server: {
    port: 5173,
  },
});
