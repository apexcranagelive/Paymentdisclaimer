import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'copy-static-portal-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const dirsToCopy = ['assets', 'translations'];
          const filesToCopy = ['config.json', 'firebase-applet-config.json', 'robots.txt', 'sitemap.xml', 'README.md'];

          for (const dir of dirsToCopy) {
            const srcPath = path.resolve(__dirname, dir);
            const destPath = path.resolve(distDir, dir);
            if (fs.existsSync(distDir) && fs.existsSync(srcPath)) {
              fs.cpSync(srcPath, destPath, {recursive: true, force: true});
            }
          }

          for (const file of filesToCopy) {
            const srcFile = path.resolve(__dirname, file);
            const destFile = path.resolve(distDir, file);
            if (fs.existsSync(distDir) && fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, destFile);
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        external: [/^https:\/\/www\.gstatic\.com\//],
        input: {
          index: path.resolve(__dirname, 'index.html'),
          disclaimer: path.resolve(__dirname, 'disclaimer.html'),
          paymentNotice: path.resolve(__dirname, 'payment-notice.html'),
          refundPolicy: path.resolve(__dirname, 'refund-policy.html'),
          customerSafety: path.resolve(__dirname, 'customer-safety.html'),
          contact: path.resolve(__dirname, 'contact.html'),
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
