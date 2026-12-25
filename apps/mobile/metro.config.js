const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);
config.resolver.unstable_enablePackageExports = true;

const finalConfig = withNativewind(config, {
  // inline variables break PlatformColor in CSS variables
  inlineVariables: false,
  // We add className support manually via wrappers
  globalClassNamePolyfill: false,
  input: './src/global.css',
});

// Force a single React 18 / React Native 0.76 instance across hoisted monorepo deps
const prevResolveRequest = finalConfig.resolver.resolveRequest;
finalConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === 'react' ||
    moduleName.startsWith('react/') ||
    moduleName === 'react-native' ||
    moduleName.startsWith('react-native/')
  ) {
    const redirectedContext = {
      ...context,
      originModulePath: path.join(__dirname, 'package.json'),
    };
    return prevResolveRequest
      ? prevResolveRequest(redirectedContext, moduleName, platform)
      : redirectedContext.resolveRequest(redirectedContext, moduleName, platform);
  }
  return prevResolveRequest
    ? prevResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = finalConfig;
