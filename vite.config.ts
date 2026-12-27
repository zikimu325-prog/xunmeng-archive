import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteMode = (env.VITE_SITE_MODE || process.env.VITE_SITE_MODE || 'studio')
    .trim()
    .toLowerCase();
  const isPublic = siteMode === 'public';
  const basePath = env.VITE_BASE_PATH || process.env.VITE_BASE_PATH || '/';

  return {
    base: basePath,
    plugins: [react()],
    resolve: {
      alias: isPublic
        ? {
            // 公开站构建时，强制将数据提供者指向已物理剔除创作者密级的纯净 JSON 模块
            [path.resolve(__dirname, 'src/data/datasetProvider.ts')]: path.resolve(
              __dirname,
              'src/data/datasetProvider.public.ts'
            ),
            './data/datasetProvider': path.resolve(
              __dirname,
              'src/data/datasetProvider.public.ts'
            ),
            '../data/datasetProvider': path.resolve(
              __dirname,
              'src/data/datasetProvider.public.ts'
            )
          }
        : {}
    },
    server: {
      host: '127.0.0.1',
      port: 5173
    }
  };
});
