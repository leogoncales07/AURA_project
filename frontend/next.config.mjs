import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, ''),
  // Keep the running Turbopack server independent of the standalone build.
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  output: 'standalone',
  async redirects() {
    const antigos = {
      '/account': '/definicoes',
      '/assessment': '/avaliacoes',
      '/chat': '/conversa',
      '/dashboard': '/inicio',
      '/download': '/descarregar',
      '/inqueritos': '/avaliacoes',
      '/intake': '/primeiros-passos',
      '/login': '/entrar',
      '/meditations': '/meditacoes',
      '/privacy': '/privacidade',
      '/reports': '/progresso',
      '/settings': '/definicoes',
      '/signup': '/criar-conta',
      '/sleep': '/sono',
      '/terms': '/termos',
    };
    return Object.entries(antigos).map(([source, destination]) => ({
      source, destination, permanent: true,
    }));
  },
  async rewrites() {
    // O Supabase usa este endereço nos links enviados por e-mail.
    return [{ source: '/reset-password', destination: '/repor-palavra-passe' }];
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
