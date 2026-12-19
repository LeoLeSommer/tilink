import { ShoppingBag } from "lucide-react";

import type { WidgetDefinition } from "@/features/home/widgets/definition";
import { shopModel } from "@/features/home/widgets/shop/model";
import ShopOverlay from "@/features/home/widgets/shop/ShopOverlay";
import ShopToolbarActions from "@/features/home/widgets/shop/ShopToolbarActions";
import ShopWidget from "@/features/home/widgets/shop/ShopWidget";
import type { ShopWidgetData } from "@/features/home/widgets/shop/types";

export const shopDefinition = {
  ...shopModel,
  Icon: ShoppingBag,
  Body: ShopWidget,
  ToolbarActions: ShopToolbarActions,
  Overlay: ShopOverlay,
} satisfies WidgetDefinition<ShopWidgetData>;
