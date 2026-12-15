export type DeviceKind = "iphone" | "ipad" | "android" | "windows" | "macos" | "other";

export type BrowserKind =
  | "safari"
  | "chrome"
  | "edge"
  | "samsung"
  | "coccoc"
  | "firefox"
  | "opera"
  | "zalo"
  | "facebook"
  | "instagram"
  | "tiktok"
  | "line"
  | "other";

export type IosVersionBucket = "ios26" | "ios18" | "ios17" | "ios16_4" | "ios15_legacy";

export interface OsVersionInfo {
  major: number;
  minor: number;
  label: string;
}

export interface DeviceEnvironment {
  device: DeviceKind;
  deviceLabel: string;
  isMobileOrTablet: boolean;
  isAppleMobile: boolean;
  osVersion: OsVersionInfo | null;
  iosBucket: IosVersionBucket | null;
  browser: BrowserKind;
  browserLabel: string;
  isInAppBrowser: boolean;
}

export interface PwaGuideStep {
  title: string;
  detail: string;
}

export interface PwaInstallGuide {
  title: string;
  subtitle: string;
  warning?: string;
  note?: string;
  needsCopyLink: boolean;
  preferredBrowserName: string;
  steps: PwaGuideStep[];
}

export const IOS_VERSION_OPTIONS: Array<{ id: IosVersionBucket; label: string }> = [
  { id: "ios26", label: "iOS 26+" },
  { id: "ios18", label: "iOS 18" },
  { id: "ios17", label: "iOS 17" },
  { id: "ios16_4", label: "iOS 16.4 – 16.7" },
  { id: "ios15_legacy", label: "iOS 15 trở xuống" },
];

export function mapIosVersionToBucket(major: number, minor = 0): IosVersionBucket {
  if (major >= 26 || major >= 19) return "ios26";
  if (major >= 18) return "ios18";
  if (major >= 17) return "ios17";
  if (major > 16 || (major === 16 && minor >= 4)) return "ios16_4";
  return "ios15_legacy";
}

function detectBrowser(ua: string, isAppleMobile: boolean): { browser: BrowserKind; label: string; isInApp: boolean } {
  if (/Zalo/i.test(ua)) return { browser: "zalo", label: "Trình duyệt trong Zalo", isInApp: true };
  if (/FBAN|FBAV|FB_IAB|Messenger/i.test(ua)) {
    return { browser: "facebook", label: "Trình duyệt trong Facebook / Messenger", isInApp: true };
  }
  if (/Instagram/i.test(ua)) return { browser: "instagram", label: "Trình duyệt trong Instagram", isInApp: true };
  if (/BytedanceWebview|TikTok|musical_ly/i.test(ua)) {
    return { browser: "tiktok", label: "Trình duyệt trong TikTok", isInApp: true };
  }
  if (/Line\//i.test(ua)) return { browser: "line", label: "Trình duyệt trong LINE", isInApp: true };

  if (/coc_coc_browser|CocCoc/i.test(ua)) return { browser: "coccoc", label: "Cốc Cốc", isInApp: false };
  if (/SamsungBrowser/i.test(ua)) return { browser: "samsung", label: "Samsung Internet", isInApp: false };
  if (/EdgiOS|EdgA|Edg\//i.test(ua)) return { browser: "edge", label: "Microsoft Edge", isInApp: false };
  if (/OPiOS|OPR\//i.test(ua)) return { browser: "opera", label: "Opera", isInApp: false };
  if (/FxiOS|Firefox/i.test(ua)) return { browser: "firefox", label: "Firefox", isInApp: false };
  if (/CriOS|Chrome\//i.test(ua)) return { browser: "chrome", label: "Google Chrome", isInApp: false };
  if (/Safari\//i.test(ua) && !/Chrome|Chromium|Android/i.test(ua)) {
    return { browser: "safari", label: "Safari", isInApp: false };
  }
  if (isAppleMobile && /AppleWebKit/i.test(ua) && !/Safari/i.test(ua)) {
    return { browser: "other", label: "Trình duyệt trong ứng dụng", isInApp: true };
  }
  return { browser: "other", label: "Trình duyệt web", isInApp: false };
}

export function detectDeviceEnvironment(
  ua: string,
  platform = "",
  maxTouchPoints = 0
): DeviceEnvironment {
  const isIpad =
    /iPad/i.test(ua) ||
    (/Macintosh|MacIntel/i.test(ua || platform) && maxTouchPoints > 1);
  const isIphone = !isIpad && /iPhone|iPod/i.test(ua);
  const isAndroid = !isIpad && !isIphone && /Android/i.test(ua);
  const isWindows = !isAndroid && /Windows/i.test(ua);
  const isMacos = !isIpad && !isIphone && !isAndroid && /Macintosh|Mac OS X/i.test(ua);

  const device: DeviceKind = isIpad
    ? "ipad"
    : isIphone
    ? "iphone"
    : isAndroid
    ? "android"
    : isWindows
    ? "windows"
    : isMacos
    ? "macos"
    : "other";

  const deviceLabelMap: Record<DeviceKind, string> = {
    iphone: "iPhone",
    ipad: "iPad",
    android: "Android",
    windows: "Windows",
    macos: "macOS",
    other: "Thiết bị web",
  };

  const isAppleMobile = device === "iphone" || device === "ipad";
  const isMobileOrTablet = isAppleMobile || device === "android";

  let osVersion: OsVersionInfo | null = null;
  let iosBucket: IosVersionBucket | null = null;

  if (isAppleMobile) {
    const iosMatch = ua.match(/OS (\d+)[_.](\d+)/i);
    const safariVerMatch = ua.match(/Version\/(\d+)\.(\d+)/i);
    if (iosMatch) {
      const major = parseInt(iosMatch[1], 10);
      const minor = parseInt(iosMatch[2], 10);
      const prefix = device === "ipad" ? "iPadOS" : "iOS";
      osVersion = { major, minor, label: `${prefix} ${major}.${minor}` };
      iosBucket = mapIosVersionToBucket(major, minor);
    } else if (device === "ipad" && safariVerMatch) {
      // iPadOS 13+ Safari sends desktop Mac UA with Safari Version matching iPadOS version
      const major = parseInt(safariVerMatch[1], 10);
      const minor = parseInt(safariVerMatch[2], 10);
      osVersion = { major, minor, label: `iPadOS ${major}.${minor}` };
      iosBucket = mapIosVersionToBucket(major, minor);
    } else {
      iosBucket = "ios18";
    }
  } else if (device === "android") {
    const andMatch = ua.match(/Android (\d+)(?:\.(\d+))?/i);
    if (andMatch) {
      const major = parseInt(andMatch[1], 10);
      const minor = andMatch[2] ? parseInt(andMatch[2], 10) : 0;
      osVersion = { major, minor, label: `Android ${major}${minor ? `.${minor}` : ""}` };
    }
  }

  const { browser, label: browserLabel, isInApp } = detectBrowser(ua, isAppleMobile);

  return {
    device,
    deviceLabel: deviceLabelMap[device],
    isMobileOrTablet,
    isAppleMobile,
    osVersion,
    iosBucket,
    browser,
    browserLabel,
    isInAppBrowser: isInApp,
  };
}

export function getPwaInstallGuide(
  env: DeviceEnvironment,
  overrides?: { iosBucket?: IosVersionBucket; browser?: BrowserKind }
): PwaInstallGuide {
  const device = env.device;
  const browser = overrides?.browser ?? env.browser;
  const iosBucket = overrides?.iosBucket ?? env.iosBucket ?? "ios18";
  const isInApp =
    browser === "zalo" ||
    browser === "facebook" ||
    browser === "instagram" ||
    browser === "tiktok" ||
    browser === "line";

  // 1. iPhone & iPad
  if (device === "iphone" || device === "ipad") {
    const deviceName = device === "ipad" ? "iPad" : "iPhone";
    const osName = device === "ipad" ? "iPadOS" : "iOS";
    const shareLocation =
      device === "ipad"
        ? "ở góc trên bên phải thanh địa chỉ Safari"
        : "ở chính giữa thanh công cụ dưới cùng của Safari";

    // In-app browser on iPhone/iPad (Zalo, Facebook, TikTok, Instagram)
    if (isInApp) {
      return {
        title: `Mở bằng Safari để cài ứng dụng trên ${deviceName}`,
        subtitle: `Bạn đang mở từ ${env.browserLabel}. Trình duyệt trong ứng dụng này không hỗ trợ thêm app vào màn hình chính.`,
        warning: `Vui lòng chuyển sang trình duyệt Safari trên ${deviceName} để cài đặt ứng dụng Bếp Bánh Cô Tiên.`,
        needsCopyLink: true,
        preferredBrowserName: "Safari",
        steps: [
          {
            title: "Bước 1: Mở bằng trình duyệt Safari",
            detail:
              browser === "zalo"
                ? "Nhấn biểu tượng ⋯ (3 chấm góc trên phải Zalo) → chọn \"Mở bằng Safari\", hoặc nhấn nút Sao chép đường dẫn bên dưới rồi dán vào Safari."
                : "Nhấn biểu tượng ⋯ hoặc nút Chia sẻ ở góc màn hình → chọn \"Mở bằng Safari\" (Open in Safari), hoặc sao chép đường dẫn rồi mở Safari.",
          },
          {
            title: "Bước 2: Thêm vào Màn hình chính trong Safari",
            detail: `Trong Safari, nhấn nút Chia sẻ (biểu tượng mũi tên lên ↑) ${shareLocation} → chọn "Thêm vào MH chính" (Add to Home Screen) → bấm "Thêm".`,
          },
          {
            title: "Bước 3: Mở ứng dụng từ màn hình chính",
            detail: `Thoát trình duyệt, nhấn vào biểu tượng Bếp Cô Tiên trên màn hình chính ${deviceName} để đăng nhập và nhận thông báo đơn hàng.`,
          },
        ],
      };
    }

    // Non-Safari browsers on iPhone/iPad (Chrome, Edge, Cốc Cốc, Firefox, Opera)
    if (browser === "chrome") {
      if (iosBucket === "ios15_legacy") {
        return {
          title: `Chuyển sang Safari để cài trên ${deviceName} (${osName} 15 trở xuống)`,
          subtitle: `Chrome trên ${osName} 15 trở xuống không hỗ trợ thêm ứng dụng PWA trực tiếp.`,
          warning: "Hãy sao chép đường dẫn bên dưới và mở bằng Safari để cài đặt.",
          needsCopyLink: true,
          preferredBrowserName: "Safari",
          steps: [
            {
              title: "Bước 1: Sao chép đường dẫn & mở Safari",
              detail: "Bấm nút \"Sao chép đường dẫn\" bên dưới, sau đó mở ứng dụng Safari và dán vào thanh địa chỉ.",
            },
            {
              title: "Bước 2: Nhấn Chia sẻ (↑) → Thêm vào MH chính",
              detail: `Trong Safari, nhấn biểu tượng Chia sẻ (↑) ${shareLocation} → chọn "Thêm vào MH chính" → bấm "Thêm".`,
            },
            {
              title: "Bước 3: Mở biểu tượng Bếp Cô Tiên",
              detail: "Mở ứng dụng từ màn hình chính để vào thẳng giao diện đăng nhập.",
            },
          ],
        };
      }

      return {
        title: `Cài ứng dụng bằng Chrome trên ${deviceName} (${IOS_VERSION_OPTIONS.find((o) => o.id === iosBucket)?.label || osName})`,
        subtitle: `Chrome trên ${osName} 16.4+ hỗ trợ thêm ứng dụng trực tiếp. Bạn cũng có thể mở bằng Safari để ổn định nhất.`,
        needsCopyLink: false,
        preferredBrowserName: "Chrome hoặc Safari",
        note: "Nếu không thấy mục Thêm vào MH chính trong Chrome, hãy sao chép link và mở bằng Safari.",
        steps: [
          {
            title: "Bước 1: Nhấn nút Chia sẻ (↑) trên thanh địa chỉ Chrome",
            detail: "Chạm biểu tượng hình vuông có mũi tên hướng lên (↑) nằm ở góc phải thanh địa chỉ trên cùng của Chrome.",
          },
          {
            title: "Bước 2: Chọn \"Thêm vào MH chính\" (Add to Home Screen)",
            detail: "Vuốt lên trong bảng chọn → nhấn \"Thêm vào MH chính\" → kiểm tra tên Bếp Cô Tiên → bấm \"Thêm\" (Add).",
          },
          {
            title: "Bước 3: Mở ứng dụng Bếp Cô Tiên",
            detail: `Đóng Chrome, chạm biểu tượng Bếp Cô Tiên trên màn hình chính ${deviceName} để đăng nhập và bật thông báo đơn hàng.`,
          },
        ],
      };
    }

    if (browser !== "safari") {
      return {
        title: `Mở bằng Safari để cài ứng dụng trên ${deviceName}`,
        subtitle: `Trình duyệt ${env.browserLabel} trên ${osName} bị giới hạn tính năng cài PWA và thông báo đẩy.`,
        warning: `Để ứng dụng hoạt động đầy đủ và nhận thông báo đơn hàng trên ${deviceName}, vui lòng mở bằng Safari.`,
        needsCopyLink: true,
        preferredBrowserName: "Safari",
        steps: [
          {
            title: "Bước 1: Sao chép đường dẫn website",
            detail: "Nhấn nút \"Sao chép đường dẫn\" bên dưới.",
          },
          {
            title: "Bước 2: Dán vào trình duyệt Safari",
            detail: `Mở ứng dụng Safari có sẵn trên ${deviceName} → dán đường dẫn và truy cập.`,
          },
          {
            title: "Bước 3: Thêm vào Màn hình chính",
            detail: `Trong Safari, nhấn Chia sẻ (↑) ${shareLocation} → chọn "Thêm vào MH chính" → bấm "Thêm", rồi mở app từ màn hình chính.`,
          },
        ],
      };
    }

    // Safari on iPhone / iPad — Detailed per iOS/iPadOS version!
    if (iosBucket === "ios26") {
      return {
        title: `Cài ứng dụng trên ${deviceName} (${osName} 26+ · Safari)`,
        subtitle: `Hướng dẫn chuẩn cho giao diện Safari mới trên ${osName} 26+.`,
        needsCopyLink: false,
        preferredBrowserName: "Safari",
        note: "Đảm bảo công tắc \"Mở như ứng dụng web\" (Open as Web App) đang bật để mở toàn màn hình và nhận thông báo đẩy.",
        steps: [
          {
            title: "Bước 1: Mở menu Chia sẻ trên Safari",
            detail:
              device === "ipad"
                ? "Nhấn biểu tượng Chia sẻ (↑) trên thanh công cụ phía trên của Safari."
                : "Nhấn biểu tượng ⋯ (3 chấm góc dưới bên phải thanh địa chỉ Safari) → chọn \"Chia sẻ\" (Share ↑).",
          },
          {
            title: "Bước 2: Chọn \"Thêm vào MH chính\"",
            detail: "Cuộn xuống (hoặc nhấn \"Xem thêm\" nếu bị ẩn) → chọn \"Thêm vào MH chính\" (Add to Home Screen).",
          },
          {
            title: "Bước 3: Bật \"Mở như ứng dụng web\" & bấm Thêm",
            detail: "Kiểm tra công tắc \"Mở như ứng dụng web\" đang BẬT → nhấn \"Thêm\" ở góc trên phải.",
          },
          {
            title: "Bước 4: Mở ứng dụng từ màn hình chính",
            detail: `Thoát Safari và chạm biểu tượng Bếp Cô Tiên trên màn hình chính ${deviceName} để vào giao diện đăng nhập.`,
          },
        ],
      };
    }

    if (iosBucket === "ios18") {
      return {
        title: `Cài ứng dụng trên ${deviceName} (${osName} 18 · Safari)`,
        subtitle: `Làm theo 3 bước đơn giản ngay trên trình duyệt Safari ${osName} 18.`,
        needsCopyLink: false,
        preferredBrowserName: "Safari",
        steps: [
          {
            title: "Bước 1: Nhấn nút Chia sẻ (↑)",
            detail: `Nhấn vào biểu tượng hình vuông có mũi tên hướng lên (↑) ${shareLocation}.`,
          },
          {
            title: "Bước 2: Chọn \"Thêm vào MH chính\" (Add to Home Screen)",
            detail: "Vuốt danh sách lên → chọn dòng \"Thêm vào MH chính\" có biểu tượng dấu cộng (+) → bấm \"Thêm\" ở góc trên phải.",
          },
          {
            title: "Bước 3: Mở ứng dụng Bếp Cô Tiên",
            detail: `Thoát Safari, nhấn vào biểu tượng Bếp Cô Tiên vừa xuất hiện trên màn hình chính ${deviceName} để đăng nhập và bật thông báo.`,
          },
        ],
      };
    }

    if (iosBucket === "ios17" || iosBucket === "ios16_4") {
      const verLabel = iosBucket === "ios17" ? `${osName} 17` : `${osName} 16.4 – 16.7`;
      return {
        title: `Cài ứng dụng trên ${deviceName} (${verLabel} · Safari)`,
        subtitle: `Phiên bản ${verLabel} hỗ trợ đầy đủ ứng dụng PWA và thông báo đẩy đơn hàng.`,
        needsCopyLink: false,
        preferredBrowserName: "Safari",
        steps: [
          {
            title: "Bước 1: Nhấn biểu tượng Chia sẻ (↑)",
            detail: `Chạm nút Chia sẻ (hình vuông mũi tên lên ↑) ${shareLocation}.`,
          },
          {
            title: "Bước 2: Thêm vào Màn hình chính",
            detail: "Cuộn xuống chọn \"Thêm vào MH chính\" (Add to Home Screen) → nhấn \"Thêm\" (Add).",
          },
          {
            title: "Bước 3: Mở app từ màn hình chính",
            detail: "Mở biểu tượng Bếp Cô Tiên ngoài màn hình chính → chấp nhận mở thông báo và đăng nhập.",
          },
        ],
      };
    }

    // iOS 15 or older
    return {
      title: `Cài ứng dụng trên ${deviceName} (${osName} 15 trở xuống · Safari)`,
      subtitle: "Hướng dẫn cài đặt cho phiên bản iOS cũ.",
      warning: `Thiết bị đang dùng ${osName} 15 trở xuống: vẫn cài được ứng dụng ra màn hình chính, nhưng bạn nên cập nhật lên ${osName} 16.4+ để nhận thông báo đẩy đơn hàng.`,
      needsCopyLink: false,
      preferredBrowserName: "Safari",
      steps: [
        {
          title: "Bước 1: Nhấn biểu tượng Chia sẻ (↑)",
          detail: `Nhấn nút Chia sẻ (↑) ${shareLocation}.`,
        },
        {
          title: "Bước 2: Chọn \"Thêm vào MH chính\"",
          detail: "Cuộn xuống chọn \"Thêm vào MH chính\" → nhấn \"Thêm\" ở góc trên bên phải.",
        },
        {
          title: "Bước 3: Mở từ màn hình chính",
          detail: "Chạm vào biểu tượng Bếp Cô Tiên ngoài màn hình chính để đăng nhập và đặt bánh.",
        },
      ],
    };
  }

  // 2. Android
  if (device === "android") {
    const andLabel = env.osVersion ? env.osVersion.label : "Android";

    if (isInApp) {
      return {
        title: `Mở bằng Google Chrome để cài ứng dụng (${andLabel})`,
        subtitle: `Bạn đang mở từ ${env.browserLabel}. Hãy chuyển sang Chrome để cài đặt ứng dụng Bếp Bánh Cô Tiên.`,
        warning: "Trình duyệt trong Zalo / Facebook / TikTok không hỗ trợ cài ứng dụng PWA.",
        needsCopyLink: true,
        preferredBrowserName: "Google Chrome",
        steps: [
          {
            title: "Bước 1: Mở bằng trình duyệt Chrome",
            detail:
              browser === "zalo"
                ? "Nhấn biểu tượng ⋯ (góc trên phải Zalo) → chọn \"Mở bằng trình duyệt\" (Chrome), hoặc bấm nút Sao chép đường dẫn bên dưới rồi dán vào Chrome."
                : "Nhấn biểu tượng ⋮ hoặc ⋯ ở góc trên phải → chọn \"Mở bằng Chrome\" (Open in Chrome).",
          },
          {
            title: "Bước 2: Cài đặt ứng dụng",
            detail: "Trong Chrome, bấm nút \"Cài đặt ứng dụng ngay\" (hoặc menu ⋮ → \"Cài đặt ứng dụng\" / \"Thêm vào màn hình chính\").",
          },
          {
            title: "Bước 3: Mở ứng dụng Bếp Cô Tiên",
            detail: "Mở biểu tượng Bếp Cô Tiên trên màn hình chính Android để đăng nhập và bật thông báo đơn hàng.",
          },
        ],
      };
    }

    if (browser === "samsung") {
      return {
        title: `Cài ứng dụng trên Android (${andLabel} · Samsung Internet)`,
        subtitle: "Samsung Internet hỗ trợ cài đặt PWA cực nhanh chỉ với 2 chạm.",
        needsCopyLink: false,
        preferredBrowserName: "Samsung Internet",
        steps: [
          {
            title: "Bước 1: Bấm nút Cài đặt hoặc biểu tượng mũi tên (↓)",
            detail: "Nhấn nút \"Cài đặt ứng dụng ngay\" bên trên (nếu có), hoặc chạm biểu tượng mũi tên tải xuống (↓) trên thanh địa chỉ / menu ☰ góc dưới phải.",
          },
          {
            title: "Bước 2: Chọn \"Thêm trang vào\" → \"Màn hình chờ\"",
            detail: "Xác nhận \"Cài đặt\" / \"Thêm\" để đưa ứng dụng Bếp Cô Tiên ra màn hình chính.",
          },
          {
            title: "Bước 3: Mở ứng dụng Bếp Cô Tiên",
            detail: "Đóng trình duyệt và mở biểu tượng Bếp Cô Tiên trên màn hình chính để đăng nhập.",
          },
        ],
      };
    }

    if (browser === "firefox") {
      return {
        title: `Cài ứng dụng trên Android (${andLabel} · Firefox)`,
        subtitle: "Hướng dẫn cài đặt ứng dụng Bếp Bánh Cô Tiên từ Firefox Android.",
        needsCopyLink: false,
        preferredBrowserName: "Firefox hoặc Chrome",
        steps: [
          {
            title: "Bước 1: Mở menu ⋮ của Firefox",
            detail: "Nhấn biểu tượng ⋮ (3 chấm dọc) trên thanh địa chỉ Firefox.",
          },
          {
            title: "Bước 2: Chọn \"Cài đặt\" (Install) hoặc \"Thêm vào màn hình chính\"",
            detail: "Xác nhận thêm ứng dụng Bếp Cô Tiên ra màn hình chính.",
          },
          {
            title: "Bước 3: Mở ứng dụng từ màn hình chính",
            detail: "Chạm biểu tượng Bếp Cô Tiên để vào thẳng giao diện đăng nhập.",
          },
        ],
      };
    }

    if (browser === "edge" || browser === "coccoc" || browser === "opera") {
      return {
        title: `Cài ứng dụng trên Android (${andLabel} · ${env.browserLabel})`,
        subtitle: `Hướng dẫn cài đặt PWA trên ${env.browserLabel} (khuyên dùng Google Chrome nếu không thấy nút Cài đặt).`,
        needsCopyLink: false,
        preferredBrowserName: env.browserLabel,
        steps: [
          {
            title: `Bước 1: Mở menu của ${env.browserLabel}`,
            detail: "Nhấn nút \"Cài đặt ứng dụng ngay\" bên trên nếu có, hoặc nhấn biểu tượng menu (☰ hoặc ⋮) ở góc màn hình.",
          },
          {
            title: "Bước 2: Chọn \"Thêm vào điện thoại\" / \"Cài đặt ứng dụng\"",
            detail: "Bấm \"Cài đặt\" (Install) để cài Bếp Cô Tiên vào màn hình chính.",
          },
          {
            title: "Bước 3: Mở ứng dụng Bếp Cô Tiên",
            detail: "Mở biểu tượng Bếp Cô Tiên từ màn hình chính điện thoại để đăng nhập.",
          },
        ],
      };
    }

    // Default Android Chrome
    return {
      title: `Cài ứng dụng trên Android (${andLabel} · Chrome)`,
      subtitle: "Cài ứng dụng Bếp Bánh Cô Tiên chỉ trong 5 giây bằng Google Chrome.",
      needsCopyLink: false,
      preferredBrowserName: "Google Chrome",
      steps: [
        {
          title: "Bước 1: Nhấn nút \"Cài đặt ứng dụng ngay\" hoặc mở menu ⋮",
          detail: "Nếu có nút màu xanh đậm bên trên, chạm ngay để cài. Nếu chưa hiện, nhấn dấu ⋮ (3 chấm góc trên bên phải Chrome).",
        },
        {
          title: "Bước 2: Chọn \"Cài đặt ứng dụng\" (Install App)",
          detail: "Hoặc chọn \"Thêm vào màn hình chính\" → bấm \"Cài đặt\" (Install) và chờ vài giây.",
        },
        {
          title: "Bước 3: Mở ứng dụng Bếp Cô Tiên",
          detail: "Mở biểu tượng Bếp Cô Tiên ngoài màn hình chính điện thoại để đăng nhập và nhận thông báo đơn hàng.",
        },
      ],
    };
  }

  // 3. Desktop (Windows / macOS / Other)
  if (device === "windows") {
    return {
      title: "Hướng dẫn cài đặt trên Windows",
      subtitle: "Cài đặt ứng dụng máy tính để quản lý đơn hàng và nhận thông báo nhanh.",
      needsCopyLink: false,
      preferredBrowserName: "Chrome hoặc Edge",
      steps: [
        {
          title: "Bước 1: Mở bằng Google Chrome hoặc Microsoft Edge",
          detail: "Nhấn nút \"Cài đặt ngay\" bên trên, hoặc nhấn biểu tượng Cài đặt (màn hình có dấu mũi tên) ở cuối thanh địa chỉ.",
        },
        {
          title: "Bước 2: Xác nhận Cài đặt (Install)",
          detail: "Ứng dụng Bếp Bánh Cô Tiên sẽ xuất hiện trên Desktop / Start Menu và mở trực tiếp ở giao diện đăng nhập.",
        },
      ],
    };
  }

  if (device === "macos") {
    return {
      title: "Hướng dẫn cài đặt trên macOS",
      subtitle: "Hỗ trợ Safari (macOS Sonoma 14+) và Google Chrome / Edge.",
      needsCopyLink: false,
      preferredBrowserName: "Safari hoặc Chrome",
      steps: [
        {
          title: "Trên Safari (macOS 14+)",
          detail: "Chọn menu Tệp (File) → \"Thêm vào Dock...\" (Add to Dock) → bấm Thêm.",
        },
        {
          title: "Trên Chrome / Edge",
          detail: "Nhấn nút \"Cài đặt ngay\" bên trên hoặc biểu tượng Install trên thanh địa chỉ.",
        },
      ],
    };
  }

  return {
    title: "Hướng dẫn cài đặt ứng dụng PWA",
    subtitle: "Mở website bằng Safari, Google Chrome hoặc Microsoft Edge để cài ứng dụng.",
    needsCopyLink: false,
    preferredBrowserName: "Chrome hoặc Safari",
    steps: [
      {
        title: "Bước 1: Mở menu trình duyệt",
        detail: "Chọn \"Cài đặt ứng dụng\" (Install App) hoặc \"Thêm vào màn hình chính\" (Add to Home Screen).",
      },
      {
        title: "Bước 2: Mở ứng dụng vừa cài",
        detail: "Chạm vào biểu tượng Bếp Cô Tiên để đăng nhập và sử dụng đầy đủ tính năng.",
      },
    ],
  };
}
