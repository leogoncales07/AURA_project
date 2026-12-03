const { withAndroidManifest } = require('expo/config-plugins');

// Only applied to the internal school APK: the local backend uses LAN HTTP.
module.exports = config => withAndroidManifest(config, result => {
  result.modResults.manifest.application[0].$['android:usesCleartextTraffic'] = 'true';
  return result;
});
