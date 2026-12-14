# Design Tokens & 5 Kombai Reference Mapping — Bếp Bánh Cô Tiên

All 5 Kombai reference screenshots (`.webp`) and live HTML sources (`.html`) were fetched and inspected prior to implementation.

## 1. Brand Color Palette
| Token | Hex | Role |
|---|---|---|
| `--brand-navy` | `#10083F` | Primary actions, headings, high-contrast brand ink |
| `--brand-pastel-pink` | `#F6DDE0` | Soft surface accents, active nav tint, hero highlights |
| `--brand-soft-pink` | `#F8C9D0` | Secondary badges, hover tints, decorative accents |
| `--brand-white` | `#FFFFFF` | Elevated cards, modals, input surfaces |
| `--brand-cream` | `#FFF9F5` | Page canvas (Warm Cream) |
| `--brand-olive` | `#A2AD55` | Success states, delivered steps, verified badges |
| `--brand-text` | `#252033` | Primary body text |

## 2. Typography
- **Heading Serif**: `Cormorant Garamond` / `Playfair Display` (Vietnamese subset enabled)
- **Body Sans**: `Be Vietnam Pro` (full Vietnamese diacritics support)
- **Tabular Numbers**: `font-variant-numeric: tabular-nums` for VND prices, order codes, dates, totals

## 3. Extracted Reference Tokens & Brand Adaptations

### 3.1. Settings — Cordial (`/account/settings`)
- **Layout**: Contained 2-pane shell (`max-w-[1180px]`): `280px` left settings sidebar (`#FCF8F9`) + scrollable right content pane (`padding: 26px 44px`, field group `max-width: 640px`).
- **Components**: 74px circular avatar row with Upload/Remove buttons + 4MB hint; 1px bordered inputs (`padding: 11px 14px`, `radius: 8px`) with focus ring; hairline `#10083F/10%` dividers; Google connection status & session management (no email/password change if account has no password, or dedicated password section when applicable).
- **States**: Hover, focus-visible ring, active nav (`#F6DDE0` tint + `#10083F` ink), disabled states.

### 3.2. User Profile — Otterly (`/account`)
- **Layout**: 3-column desktop shell (`250px` left nav + `minmax(0,1fr)` center column `max-w-[860px]` + `380px` right rail); collapses to 2-col at `<=1080px` and 1-col on mobile.
- **Center**: Rounded (`18px`) Navy-to-Pastel-Pink gradient hero banner with customer avatar/initials & role/tier pill, identity block (name, email, join date), CTA buttons, `2x2` Statistics grid (Total Orders, Total Spent, Reward Points, Active Vouchers — 100% real DB data), Recent Orders list with empty state.
- **Right Rail**: Quick metric counters + tabbed card (`Vouchers` / `Activity`) with real DB items and empty states.

### 3.3. Sign Up / Login — Loopli (`/login`, `/register`, `/forgot-password`, `/reset-password`)
- **Layout**: Full-bleed atmospheric Navy `#10083F` + Pastel Pink `#F6DDE0` gradient canvas with subtle floating CSS geometric shapes (hidden on `<=700px`). Centered `<BrandLogo />` above a crisp white card (`max-w-[460px]`, `rounded-[20px]`, `p-9`, elevated shadow).
- **Addendum §2 & §3 Adaptation**: Email + Password form (with show/hide password, remember me, forgot password link) + Primary Pill button + `"Hoặc"` divider + Google OAuth Pill button. Strictly NO Apple/Facebook/MoMo buttons.

### 3.4. Feedback & Report Issue — Parley (Order Detail Modals)
- **Layout**: Centered modal (`max-w-[496px]`, `rounded-[22px]`, `p-[34px_40px_26px]`, backdrop blur overlay).
- **Controls**: Interactive 5-star satisfaction selector (Feedback) or 7 issue category chips (Report Issue), `min-h-[120px]` bordered textarea with soft focus glow, optional photo attachment (issue report), centered pill Submit button, validation & feedback history.

### 3.5. Order Detail — Thistlewick (`/orders/[orderCode]`)
- **Layout**: Warm Cream `#FFF9F5` background, `max-w-[1140px]`, breadcrumb + Print button top bar, `minmax(0,1fr) 352px` 2-col grid (`<=1020px` single col).
- **Main Card**: `rounded-[14px]`, `1px` subtle border, `44px` editorial Serif status headline, 6-step horizontal progress tracker (`Đã tiếp nhận` -> `Đã xác nhận` -> `Đang chuẩn bị` -> `Sẵn sàng giao` -> `Đang giao` -> `Đã giao`), Delivery recipient/address/schedule block, item list (`60px` thumbnails, qty, unit price, line total, `Đặt lại` link).
- **Sticky Aside**: Store identity + exact support trigger (`Báo cáo vấn đề` / `Nhắn tin sđt 0989223122 để hỗ trợ`), tabular Order Summary (Subtotal, Voucher, Shipping, Surcharge, VAT, Total), **ONLY VietQR** Payment Method card (QR code, bank name, account, transfer content, status, verified transaction ref).

### 3.6. Dashboard — Maple Ridge House (`/dashboard` & `/founder`)
- **Layout & Grid**: Centered container (`max-w-[1380px]`, `px-6 py-7 lg:px-10 lg:py-9`), top header bar (64×64 raised icon + greeting/title/live clock on left; 3 tactile mode switcher pills on right), main 2-column grid (`grid-cols-1 xl:grid-cols-[1fr_360px] gap-7`). Left bento grid (`grid-cols-2 lg:grid-cols-4 gap-6 auto-rows-[minmax(176px,auto)]`) with 2×2 hero spending/revenue tile, 1×1 metric tiles, 2×1 wide voucher tile, and 2×1 Quick Actions tile; Right 360px rail with 2×2 radial SVG gauge card (`120px` recessed dials) + 3-row status/voucher & security card.
- **Typography**: Display bold headings (`24px` title, `20px` hero tile, `18px` section heading, `16px` card titles), body (`14px` / `12px` muted labels), monospace tabular metrics (`30px` hero readout, `24px` card metrics, `20px` dial readouts, `12px` live clock).
- **Palette**: Warm neumorphic stone-cream canvas (`#ECE7E1` light / `#161224` dark), deep ink (`#4A4239` / `#10083F`), muted cocoa (`#756A60`), active accents: warm amber `#E8A552`, brand olive `#A2AD55` / `#7FB069`, steel blue `#5B7DB1`, soft rose `#C86D82`.
- **Radii & Shadows**: `20px` main tiles & mode pills, `16px` inner controls & icon wells, `9999px` recessed progress tracks & circular dials. Dual-source soft shadows: `raised` (`8px 8px 16px #D6CFC6, -8px -8px 16px #FBF8F4`), `raised-sm` (`5px 5px 11px`), `recessed` (`inset 6px 6px 12px`), `recessed-sm` (`inset 4px 4px 8px`), `dim` (`4px 4px 9px`), and glowing inset active tiles (`glow-amber`, `glow-olive`, `glow-rose`).
- **Interactions**: Tactile press bounce (`active:scale-[0.97]`), mode pills toggle `raised <-> recessed`, interactive card toggles (`on <-> dim`), quick action buttons (`raised-sm <-> recessed-sm`), animated 270° SVG radial arcs respecting `prefers-reduced-motion`, accessible hover/focus rings, and clean empty states.

### 3.7. Dashboards Grid List — Kombai Reference #41 (`/dashboards` & `/dashboard` Grid View)
- **Layout & Grid**: Full-height flex workspace shell: collapsible left sidebar (`240px` desktop, `200px` tablet `<=900px`, drawer `<680px`) + `flex-1 min-w-0` main column with sticky `75px` topbar (`px-8`) and content area (`p-[25px_32px_40px]`). Dismissible onboarding banner (`min-h-[162px]`, left `112×110px` 4-plate floating SVG illustration + right title/rule/3-bullet list + rotating `×` button). Toolbar (`mt-[30px]`): Sort-by label + `201×39px` select dropdown on left; `230×35px` search input + `170×39px` warm gold CTA on right. Card grid (`mt-5`, `grid-cols-1 md:grid-cols-2 xl:grid-cols-3`, `gap-3` / `12px`): each card `min-h-[237px]`, `p-[28px_24px_20px]`, bottom-pinned metadata (`mt-auto pt-[30px]`).
- **Typography**: Clean UI sans-serif (`Be Vietnam Pro`, antialiased, tabular numerals): `19px/700/-0.028em` brand mark, `20px/600/-0.017em` topbar heading, `17px/700` banner title, `13.5px` bullets, `22px/600/-0.021em/1.24` card titles, `15px/1.45` card description (`max-w-[32ch]`) and footer metadata.
- **Palette (Light / Dark mapped per `lucianlabs.dev`)**: Canvas `#FFFFFF` / `#110E1C`, Sidebar `#F8F9FA` / `#161224`, Ink `#141C22` / `#F8F4F7`, Secondary `#3C4750` / `#D4CBD8`, Muted `#5F6B74` / `#A197B3`, Hairlines `rgba(20,28,34,0.105)` & `0.16`, Banner Soft `#E9F0F6` / `#1D2536` with `#BAD0E0` border and `#1F4667` title, Warm CTA `#E9C15A` hover `#DFB54A` text `#2C2413`, Card marks `#2A5B86` (steel navy) & `#A8455C` (berry rose).
- **Radii & Shadows**: `6px` inputs/select/icon buttons, `8px` nav items/banner/CTAs, `10px` promo & dashboard cards, `9999px` circular `46×46` icon badges & pills. Card rest `0 1px 2px rgba(20,28,34,0.04)`, card hover lift `0 10px 24px -18px rgba(20,45,64,0.55)`, focus ring `0 0 0 2px var(--gl-surface), 0 0 0 4px rgba(42,91,134,0.5)`.
- **Interactions**: `cubic-bezier(0.16,1,0.3,1)` transitions, collapsible sidebar, dismissible promo & onboarding banners, star/favorite pin-to-front sorting, 3-dot card options menu, live search & sort filtering, working "Tạo bảng theo dõi" modal, empty state with reset filter, full keyboard/ARIA/reduced-motion support.

## 4. Site-wide Craft Upgrade (6 Design References + No-AI-Slop)
- **Typography (`fontshare.com` editorial sensibility with native Vietnamese)**: Paired `Fraunces` (optical-size soft editorial serif, full `vietnamese` subset) for headings with `Be Vietnam Pro` for body & UI controls.
- **Motion (`60fps.design` + `motionsites.ai`)**: GPU-composited `transform`/`opacity` micro-interactions, `layoutId` spring active pill transitions on category filters & nav, tactile cart-add checkmark morph, smooth viewport reveal (`once: true`), gated by `useReducedMotion()`.
- **Conversion CTAs (`cta.gallery`)**: Dual-action split CTAs with clear hierarchy (primary action + low-friction secondary action), directional arrow hover nudge, framed editorial CTA strip grounded in Navy `#10083F` + Warm Cream `#FFF9F5` + Pastel Pink `#F6DDE0`.
- **Editorial Footer (`footer.design`)**: Structured 4-column studio doormat footer with direct hotline/VietQR info, PWA install hub, and full-width understated serif brand wordmark anchor.
- **Theme Discipline (`lucianlabs.dev`)**: All `--gl-*` and `--ux-*` variables mapped to light & dark themes with >=4.5:1 contrast, visible focus rings, 44px touch targets on primary mobile controls, zero decorative sparkle/AI-slop copy.

### 3.8. Civic Landing Page — Light Pastel All-Ages Adaptation (`/`)
- **Reference Inspected**: `civic.webp` + `civic.html` (Kombai Templates — Civic).
- **Layout & Grid**:
  - Editorial stacked layout on airy warm pastel canvas (`#FFF9F5`, max container `1280px`, generous section breathing room `64px–88px`).
  - **Hero Band**: Framed rounded pastel hero card (`rounded-[28px]`, warm cream-to-blush gradient `#FFFDFB -> #FDF1F3 -> #F6DDE0/65`) recreating Civic's bottom-anchored editorial composition in bright light pastel (so children & seniors read with `>= 7:1` contrast): top meta row (status pill + concise bakery label on left, factual summary `14 món · 3 nhóm bánh` on right), large bold headline with soft pastel-rose accent highlight word, 1–2 line plain Vietnamese guide, primary solid button (`Xem thực đơn và đặt bánh ↓` with circular arrow badge) + clear secondary button (`Xem tài khoản & mã giảm giá →`), balanced by a clean 3-photo real pastry showcase on desktop (stacks cleanly on tablet/mobile).
  - **Section 1 — Thực đơn chính thức (Civic Work Header Rhythm)**: Asymmetric 2-column header (`1.35fr 1fr`, bottom `1px` hairline rule) with big clear heading left + oversized tabular numeral `14` & plain description + underlined link right, followed by the full interactive 14-item menu (`Bánh Nướng`, `Bánh Kem`, `Mát Lành`) with large readable prices and `44px+` `"Thêm vào giỏ"` buttons.
  - **Section 2 — Điểm nổi bật của Bếp (Civic 3-Cell Editorial Stats Band in Warm Pastel)**: Calm pastel surface (`#FDF2F4`, `rounded-[24px]`) with hairline-divided 3-column grid: `14` món bánh làm mới mỗi ngày, `3` nhóm vị quen thuộc, and real printed menu poster frame (`/brand/special-menu.webp`), plus a direct 2-line human statement below (no scrolling marquee, no fake testimonials).
  - **Section 3 — 4 bước đặt bánh dễ hiểu (Civic Services Numbered Editorial Rows)**: Header with large title + `04` counter, followed by 4 full-width numbered horizontal rows (`01`–`04`) with hairline borders, plain Vietnamese step title, concise description, and smooth 60fps left-to-right pastel blush tint sweep (`#F6DDE0/55`, `cubic-bezier(0.16,1,0.3,1)`) on hover/focus.
- **Typography (`fontshare.com` + All-Ages Legibility)**:
  - Primary unified font: `Be Vietnam Pro` (full Vietnamese diacritics, clear open letterforms suitable for children through elderly users; body `16px / 1.6`, hero H1 `clamp(2rem, 4.4vw, 3.35rem)` bold `-0.025em`, section H2 `clamp(1.65rem, 3vw, 2.35rem)`, oversized editorial counters `clamp(2.8rem, 5.5vw, 4.4rem)` tabular-nums).
- **Palette (Default Light & Pastel)**:
  - Page Canvas `#FFF9F5`, Card White `#FFFFFF`, Pastel Pink `#F6DDE0`, Soft Rose `#F8C9D0`, Warm Peach `#FFF3E8`, Soft Sage `#EEF2DA`, Primary Ink `#10083F` (`>= 12:1` on cream/white), Secondary Ink `#3E3752` (`>= 7.5:1`), Hairline `#10083F/10`.
- **Radii & Shadows**: `28px` hero frame, `24px` band containers, `20px` product/info cards, `14px` tactile buttons (`animal-island-ui` gentle `0 3px 0` bottom edge on primary actions), `9999px` filter pills & status badges.
- **Interactions (`60fps.design` + `animal-island-ui` + `unslop-anything`)**: GPU-only hover transitions (`transform`, `opacity`, `background-color`), `layoutId` spring active tab indicator, tactile active press (`active:translate-y-[1px]`), clear `2px` focus rings, zero sparkle/buzzword slop, full `prefers-reduced-motion` support.

### 3.9. Fluenta Dashboard — Light Pastel 100% Thuần Việt Adaptation (`/dashboard` & `/founder`)
- **Reference Inspected**: `fluenta.webp` + `fluenta.html` (Kombai Dashboards — Fluenta #16).
- **Layout & Grid**:
  - 2-zone full-height shell (`grid-template-columns: 260px 1fr`, collapses to sticky mobile top bar + drawer + 1-col at `<=1024px`).
  - **Left Sidebar (`260px`)**: Warm white `#FFFFFF` surface with `1px solid rgba(16,8,63,0.09)` right hairline, `p-[24px_18px]`, official circular logo + `"Bếp Bánh Cô Tiên"` header, vertical nav list (`44px+` min-height items, `rounded-[14px]`, `14.5px` bold, `20px` icons; active item uses soft pastel pink `#F6DDE0` + `#10083F` ink + `1.5px solid #EABAC2` border).
  - **Main Workspace (`grid-template-columns: minmax(0, 1fr) 340px`, `gap: 28px`, `p: 28px 36px 56px`; collapses to 1-col `<=1024px`)**:
    - **Center Column**:
      1. **Soft Pastel Cover Banner** (`h-[190px]`, `rounded-[20px]`, calm pastel blush-to-peach gradient `#F6DDE0 -> #FCE7EA -> #FFF1E4`, zero harsh neon) with centered `128px` circular avatar/logo anchored to the bottom edge + top-right `40×40` circular Edit/Settings action button.
      2. **Identity Block** (`pb-5 border-b`): `26px–28px` bold name, email, real join date (`Tham gia từ ...`), inline real count summary (`X đơn hàng · Y mã giảm giá`), right-aligned verified/role badge + clear Customer/Admin mode switcher pill (`Tài khoản của tôi` ↔ `Quản trị cửa hàng`) when staff/admin.
      3. **Dismissible Soft-Peach Action Card** (`rounded-[20px]`, `bg-[#FFF3E8]`, `border-[#F3D8BE]`, `p-[22px_24px]`): Real actionable prompt — for Customers: welcome voucher status / quick order CTA (`Đặt bánh ngay` with warm tactile bottom shadow `0 3px 0`); for Admin/Founder: pending order / VietQR verification count CTA (`Mở danh sách đơn hàng`).
      4. **Thống kê (`2×2` Grid, `gap-4`, `1-col` mobile `<=560px`)**: `rounded-[16px]` white cards (`1px` border, `p-[18px_20px]`, `42px` pastel icon well + `22px` bold tabular number + `14px` clear Vietnamese label, optional floating pill badge):
         - Customer: **Tổng tiền đã chi**, **Mã giảm giá đang có**, **Tổng số đơn hàng**, **Điểm tích lũy**.
         - Admin/Founder: **Doanh thu đã nhận**, **Đơn chờ xác nhận**, **Đơn đã giao xong**, **Khách mới (30 ngày)**.
      5. **Đơn hàng gần đây / Món bán chạy**: Section header (`20px` bold + `"XEM TẤT CẢ"` link) + crisp clickable cards showing real orders or real top-selling cakes from PostgreSQL (with helpful empty state if 0 items).
    - **Right Column (`340px`)**:
      1. **Top Quick-Stat Bar**: Horizontal pills displaying real icons + tabular counts (Đơn hàng, Mã giảm giá, Điểm thưởng / Chờ đối soát).
      2. **Tabbed Card** (`rounded-[20px]`, white surface, 2 full-width tabs with `3px` active underline indicator):
         - Customer: **`MÃ GIẢM GIÁ`** (lists usable vouchers with 1-click `"Sao chép mã"` button + friendly empty state) & **`ĐƠN GẦN ĐÂY`** (clickable recent orders).
         - Admin: **`CẦN XỬ LÝ`** (pending orders, awaiting VietQR checks, open issues) & **`DOANH THU NGÀY`** (real 30-day bar summary).
      3. **Thao tác nhanh Card** (`rounded-[20px]`, `p-[20px]`): Clean action rows with `38×38` pastel icon tiles + plain Vietnamese labels + chevron arrows.
      4. **Compact Footer Links**: Muted Vietnamese quick links (`Thực đơn · Chính sách · Hỗ trợ · Cài ứng dụng`).
- **Cross-Screen Consistency (`screenbench` + `animal-island-ui` + `unslop-anything`)**:
  - Default theme locked to `"light"` pastel across `AppProviders`, `/api/auth/me`, `/account/settings`, `SiteFooter`, `LoopliAuthShell`, `FounderLayout`, and `CustomerProfile`.
  - 100% thuần Việt UI text everywhere, high contrast, `>= 44×44px` interactive controls, zero fake metrics.



