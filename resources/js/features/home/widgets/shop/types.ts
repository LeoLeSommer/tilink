export type ShopProduct = {
  title: string;
  priceCents: number;
  url: string;
  image?: string;
  soldOut: boolean;
};

export type ShopWidgetData = {
  type: "shop";
  products: ShopProduct[];
};
