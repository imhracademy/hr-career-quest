import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig, Plugin} from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function copyDirRecursive(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, {recursive: true});
  for (const entry of fs.readdirSync(src, {withFileTypes: true})) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function hostingerBundlePlugin(): Plugin {
  return {
    name: 'hostinger-bundle-plugin',
    closeBundle() {
      const rootDir = __dirname;
      const distDir = path.join(rootDir, 'dist');
      const deployDir = path.join(rootDir, 'deploy-hostinger');

      // Ensure assets/ (images + audio) are copied into dist/assets/
      copyDirRecursive(path.join(rootDir, 'assets'), path.join(distDir, 'assets'));

      // Copy optional custom imhr-logo.png if placed in root
      const rootLogo = path.join(rootDir, 'imhr-logo.png');
      if (fs.existsSync(rootLogo)) {
        fs.copyFileSync(rootLogo, path.join(distDir, 'imhr-logo.png'));
      }

      // Mirror dist/ into deploy-hostinger/ for direct Hostinger upload
      if (fs.existsSync(deployDir)) {
        fs.rmSync(deployDir, {recursive: true, force: true});
      }
      copyDirRecursive(distDir, deployDir);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), hostingerBundlePlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'bundle',
    sourcemap: false,
  },
  server: {
    port: 5173,
    open: false,
  },
});
