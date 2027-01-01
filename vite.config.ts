import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    proxy: {
      '/api/leetcode': {
        target: 'https://leetcode.com',
        changeOrigin: true,
        rewrite: () => '/graphql',
        headers: {
          Referer: 'https://leetcode.com/',
          Origin: 'https://leetcode.com',
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        },
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            const session = req.headers['x-leetcode-session'];
            if (typeof session === 'string' && session.trim()) {
              proxyReq.setHeader('Cookie', `LEETCODE_SESSION=${session.trim()}`);
            }
            proxyReq.removeHeader('x-leetcode-session');
          });
        },
      },
    },
  },
  preview: {
    proxy: {
      '/api/leetcode': {
        target: 'https://leetcode.com',
        changeOrigin: true,
        rewrite: () => '/graphql',
        headers: {
          Referer: 'https://leetcode.com/',
          Origin: 'https://leetcode.com',
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        },
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            const session = req.headers['x-leetcode-session'];
            if (typeof session === 'string' && session.trim()) {
              proxyReq.setHeader('Cookie', `LEETCODE_SESSION=${session.trim()}`);
            }
            proxyReq.removeHeader('x-leetcode-session');
          });
        },
      },
    },
  },
});
