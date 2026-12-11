import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { Haptics } from "@capacitor/haptics";

window.RangeOpsNative = {
  isNative: Capacitor.isNativePlatform(),
  addBackButtonListener: callback => App.addListener("backButton", callback),
  exitApp: () => App.exitApp(),
  vibrate: duration => Haptics.vibrate({ duration })
};
