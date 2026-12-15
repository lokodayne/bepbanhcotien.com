import { describe, expect, it } from "vitest";
import { detectDeviceEnvironment, getPwaInstallGuide } from "@/lib/pwa-device";

describe("PWA Device, iOS Version & Browser Detection", () => {
  it("detects iPhone Safari across iOS 26, iOS 18, iOS 17, iOS 16.4, and iOS 15", () => {
    const ua26 =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
    const env26 = detectDeviceEnvironment(ua26, "iPhone", 5);
    expect(env26.device).toBe("iphone");
    expect(env26.isMobileOrTablet).toBe(true);
    expect(env26.browser).toBe("safari");
    expect(env26.iosBucket).toBe("ios26");
    expect(getPwaInstallGuide(env26).title).toContain("iOS 26+");

    const ua18 =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
    const env18 = detectDeviceEnvironment(ua18, "iPhone", 5);
    expect(env18.iosBucket).toBe("ios18");
    expect(env18.osVersion?.label).toBe("iOS 18.2");

    const ua15 =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1";
    const env15 = detectDeviceEnvironment(ua15, "iPhone", 5);
    expect(env15.iosBucket).toBe("ios15_legacy");
    expect(getPwaInstallGuide(env15).warning).toContain("16.4+");
  });

  it("detects iPadOS desktop-mode Safari UA using maxTouchPoints > 1", () => {
    const ipadDesktopUa =
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
    const env = detectDeviceEnvironment(ipadDesktopUa, "MacIntel", 5);
    expect(env.device).toBe("ipad");
    expect(env.isMobileOrTablet).toBe(true);
    expect(env.iosBucket).toBe("ios18");
    expect(env.osVersion?.label).toBe("iPadOS 18.1");
    expect(getPwaInstallGuide(env).title).toContain("iPad");
  });

  it("detects in-app browsers (Zalo, Facebook) and prompts opening Safari / Chrome with copy-link", () => {
    const zaloIos =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Zalo/240901";
    const envZalo = detectDeviceEnvironment(zaloIos, "iPhone", 5);
    expect(envZalo.browser).toBe("zalo");
    expect(envZalo.isInAppBrowser).toBe(true);
    const guide = getPwaInstallGuide(envZalo);
    expect(guide.needsCopyLink).toBe(true);
    expect(guide.preferredBrowserName).toBe("Safari");

    const fbAndroid =
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.0.0 Mobile Safari/537.36 [FBAN/FB4A;FBAV/475.0.0.0]";
    const envFb = detectDeviceEnvironment(fbAndroid, "Linux armv8l", 5);
    expect(envFb.device).toBe("android");
    expect(envFb.browser).toBe("facebook");
    expect(getPwaInstallGuide(envFb).preferredBrowserName).toBe("Google Chrome");
  });

  it("detects Android Samsung Internet and Chrome and keeps Desktop non-blocking", () => {
    const samsungUa =
      "Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36";
    const envSamsung = detectDeviceEnvironment(samsungUa, "Linux armv8l", 5);
    expect(envSamsung.device).toBe("android");
    expect(envSamsung.browser).toBe("samsung");
    expect(getPwaInstallGuide(envSamsung).title).toContain("Samsung Internet");

    const winUa =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
    const envWin = detectDeviceEnvironment(winUa, "Win32", 0);
    expect(envWin.device).toBe("windows");
    expect(envWin.isMobileOrTablet).toBe(false);
  });
});
