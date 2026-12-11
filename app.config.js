module.exports = {
  expo: {
    icon: './assets/icon.png', name: 'MaJu', slug: 'maju', version: '0.1.0',
    orientation: 'portrait', userInterfaceStyle: 'light', newArchEnabled: true,
    ios: {
      supportsTablet: false,
      bundleIdentifier: process.env.BUNDLE_ID || 'com.example.maju',
      buildNumber: process.env.MAJU_BUILD_NUMBER || '1',
      ...(process.env.APPLE_TEAM_ID ? {appleTeamId: process.env.APPLE_TEAM_ID} : {}),
      infoPlist: {ITSAppUsesNonExemptEncryption: false, UIFileSharingEnabled: false, LSSupportsOpeningDocumentsInPlace: false},
      entitlements: {
        'com.apple.developer.kernel.extended-virtual-addressing': true,
        'com.apple.developer.kernel.increased-memory-limit': true,
      },
    },
    plugins: [
      ['expo-build-properties', {ios: {deploymentTarget: '16.0'}}],
      ['llama.rn', {enableEntitlements: false, forceCxx20: true, enableOpenCLAndHexagon: false}],
      'expo-secure-store',
    ],
    updates: {enabled: false},
  },
};
