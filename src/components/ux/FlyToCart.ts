/* Lucian UX/UI Prompt #442 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#442 */

export function launchFlyToCart(sourceEl: HTMLElement | null, imageUrl?: string | null) {
  if (typeof window === "undefined" || !sourceEl) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const targetEl = document.querySelector<HTMLElement>('[data-cart-target="true"]');
  if (!targetEl) return;

  const triggerWiggle = () => {
    targetEl.classList.remove("u442-wiggle");
    void targetEl.offsetWidth;
    targetEl.classList.add("u442-wiggle");
    window.setTimeout(() => targetEl.classList.remove("u442-wiggle"), 480);
  };

  if (reduced || typeof document.body.animate !== "function") {
    triggerWiggle();
    return;
  }

  const sRect = sourceEl.getBoundingClientRect();
  const tRect = targetEl.getBoundingClientRect();

  const startX = sRect.left + sRect.width / 2 - 22;
  const startY = sRect.top + sRect.height / 2 - 22;
  const endX = tRect.left + tRect.width / 2 - 22;
  const endY = tRect.top + tRect.height / 2 - 22;

  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 70;

  const flyer = document.createElement("div");
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: "0px",
    top: "0px",
    width: "44px",
    height: "44px",
    borderRadius: "50%",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "9999",
    boxShadow: "0 10px 22px -6px rgba(16, 8, 63, 0.35)",
    border: "2px solid #ffffff",
    backgroundColor: "#F6DDE0",
    willChange: "transform, opacity",
  });

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "";
    Object.assign(img.style, {
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block",
    });
    flyer.appendChild(img);
  }

  document.body.appendChild(flyer);

  const anim = flyer.animate(
    [
      { transform: `translate3d(${startX}px, ${startY}px, 0) scale(1)`, opacity: 1 },
      { transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.82)`, opacity: 0.96, offset: 0.52 },
      { transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.28)`, opacity: 0.2 },
    ],
    {
      duration: 520,
      easing: "cubic-bezier(0.22, 0.8, 0.3, 1)",
      fill: "forwards",
    }
  );

  anim.onfinish = () => {
    flyer.remove();
    triggerWiggle();
  };
  anim.oncancel = () => {
    flyer.remove();
  };
}
