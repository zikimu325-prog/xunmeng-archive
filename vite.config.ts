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

  const publicStubsPath = path.resolve(__dirname, 'src/components/studio/publicStubs.ts');

  return {
    base: basePath,
    plugins: [react()],
    resolve: {
      alias: isPublic
        ? [
            // 公开站构建时，强制将数据提供者指向已物理剔除创作者密级的纯净 JSON 模块
            {
              find: path.resolve(__dirname, 'src/data/datasetProvider.ts'),
              replacement: path.resolve(__dirname, 'src/data/datasetProvider.public.ts')
            },
            {
              find: './data/datasetProvider',
              replacement: path.resolve(__dirname, 'src/data/datasetProvider.public.ts')
            },
            {
              find: '../data/datasetProvider',
              replacement: path.resolve(__dirname, 'src/data/datasetProvider.public.ts')
            },
            // 公开站构建期物理剥离 Studio 编辑引导与档案工坊代码
            {
              find: path.resolve(__dirname, 'src/config/studioGuideData.ts'),
              replacement: publicStubsPath
            },
            {
              find: path.resolve(__dirname, 'src/config/studioSecretData.ts'),
              replacement: publicStubsPath
            },
            {
              find: path.resolve(__dirname, 'src/components/studio/StudioGuideDrawer.tsx'),
              replacement: publicStubsPath
            },
            {
              find: path.resolve(__dirname, 'src/components/studio/StudioInlineHint.tsx'),
              replacement: publicStubsPath
            },
            {
              find: path.resolve(__dirname, 'src/components/ArchiveManagerView.tsx'),
              replacement: publicStubsPath
            },
            {
              find: /^.*(?:^|[\\/])(?:studioGuideData|studioSecretData|StudioGuideDrawer|StudioInlineHint|ArchiveManagerView)(?:\.tsx?)?$/,
              replacement: publicStubsPath
            }
          ]
        : []
    },
    server: {
      host: '127.0.0.1',
      port: 5173
    }
  };
});
