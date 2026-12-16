import { DEVICE_KEY } from "@/consts/device.const";
import { getFid } from "@/utils/fid";
import Cookies from "js-cookie";
import { UAParser } from "ua-parser-js";
import { v4 as uuidv4 } from "uuid";

export const getDeviceInfo = async () => {
  const parser = new UAParser();
  const result = parser.getResult();
  // const token = (await getFcmToken().catch(() => "")) || "";

  let deviceId = Cookies.get(DEVICE_KEY);

  if (!deviceId) {
    deviceId = uuidv4();
    Cookies.set(DEVICE_KEY, deviceId, {
      expires: 365,
    });
  }

  // Firebase Installation ID: the backend's push-device id (legacy fcmToken still sent).
  const fid = await getFid();

  return {
    deviceId,
    deviceType: "browser",
    deviceName: `${result.browser.name} ${result.browser.version}`,
    fcmToken: "",
    ...(fid && { fid }),
    isLoggedIn: true,
    userAgent: navigator.userAgent,
  };
};
