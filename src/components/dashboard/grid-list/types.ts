export type GridListSortKey = "favorites" | "updated" | "name";

export type GridListCardTone = "navy" | "rose";

export type GridListCardIcon =
  | "grid"
  | "flag"
  | "wallet"
  | "ticket"
  | "package"
  | "cake"
  | "users"
  | "shield";

export interface GridListCardItem {
  id: string;
  title: string;
  description?: string;
  updatedLabel: string;
  updatedRank: number;
  href: string;
  tone: GridListCardTone;
  icon: GridListCardIcon;
  isCustom?: boolean;
}

export interface GridListNavItem {
  id: string;
  label: string;
  href: string;
  icon: "home" | "maple" | "grid" | "orders" | "menu" | "vouchers" | "rewards" | "customers" | "settings";
  active?: boolean;
}

export interface GridListWorkspaceData {
  primaryNav: GridListNavItem[];
  secondaryNav: GridListNavItem[];
  promo: {
    title: string;
    body: string;
    href: string;
  };
  primaryCta: {
    label: string;
    href: string;
  };
  footerHighlight: {
    label: string;
    pill: string;
    href: string;
  };
  banner: {
    title: string;
    bullets: string[];
  };
  cards: GridListCardItem[];
}
