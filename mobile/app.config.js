const app = require('./app.json');
module.exports = () => {
  if (process.env.EAS_BUILD_PROFILE === 'production') {
    for (const key of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL']) {
      if (!process.env[key]?.startsWith('https://')) throw new Error(`${key} must contain the public HTTPS URL before a production build.`);
    }
  }
  const config = structuredClone(app.expo);
  if (process.env.AURA_BUILD_TARGET === 'school-apk') {
    const urls = ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL'].map(key => {
      const url = new URL(process.env[key] || '');
      if (!['http:', 'https:'].includes(url.protocol) || ['localhost', '127.0.0.1'].includes(url.hostname)) {
        throw new Error(`${key} must point to a reachable address for the school APK.`);
      }
      return url;
    });
    if (urls.some(url => url.protocol !== urls[0].protocol)) {
      throw new Error('The school APK must use HTTPS for both services or HTTP for both LAN services.');
    }
    if (urls[0].protocol === 'http:') config.plugins.push('./plugins/with-school-network.cjs');
  }
  return config;
};
