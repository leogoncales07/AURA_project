const app = require('./app.json');
module.exports = () => {
  if (process.env.EAS_BUILD_PROFILE === 'production') {
    for (const key of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL']) {
      if (!process.env[key]?.startsWith('https://')) throw new Error(`${key} must contain the public HTTPS URL before a production build.`);
    }
  }
  const config = structuredClone(app.expo);
  if (process.env.AURA_BUILD_TARGET === 'ngrok-apk') {
    const api = new URL(process.env.EXPO_PUBLIC_API_URL || '');
    if (api.protocol !== 'https:' || !api.hostname.endsWith('.ngrok-free.dev')) {
      throw new Error('EXPO_PUBLIC_API_URL must point to the public ngrok HTTPS address.');
    }
  }
  if (process.env.AURA_BUILD_TARGET === 'school-apk') {
    for (const key of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL']) {
      const url = new URL(process.env[key] || '');
      if (!['http:', 'https:'].includes(url.protocol) || ['localhost', '127.0.0.1'].includes(url.hostname)) {
        throw new Error(`${key} must point to the computer's reachable LAN address for the school APK.`);
      }
    }
    config.plugins.push('./plugins/with-school-network.cjs');
  }
  return config;
};
