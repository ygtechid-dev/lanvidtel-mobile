import { NativeModules } from 'react-native';

const { AppLauncher } = NativeModules;

export const openApp = (packageName) => {
  console.log("Opening app with package:", packageName);
  if (AppLauncher && AppLauncher.openApp) {
    AppLauncher.openApp(packageName);
  } else {
    console.error("AppLauncher module is not available.");
  }
};
