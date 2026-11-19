import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Banking',
  slug: 'banking',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'banking',
  newArchEnabled: true,
  plugins: ['expo-router', 'expo-secure-store'],
  experiments: {
    typedRoutes: true,
  },
  ios: {
    bundleIdentifier: 'com.banking.app',
    supportsTablet: false,
  },
  android: {
    package: 'com.banking.app',
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
  },
});
