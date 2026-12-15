import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Bếp Bánh Cô Tiên — Homemade Flavors",
    short_name: "Bếp Cô Tiên",
    description:
      "Đặt 14 món bánh thủ công Homemade Flavors tại Bếp Bánh Cô Tiên. Thanh toán VietQR, thông báo trạng thái đơn hàng theo thời gian thực.",
    start_url: "/login?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#FFF9F5",
    theme_color: "#10083F",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
