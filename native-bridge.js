import { App } from "@capacitor/app";
import { Haptics } from "@capacitor/haptics";

window.RangeOpsNative = {
  isNative: window.Capacitor?.isNativePlatform?.() === true,
  addBackButtonListener: callback => App.addListener("backButton", callback),
  exitApp: () => App.exitApp(),
  vibrate: duration => Haptics.vibrate({ duration })
};
