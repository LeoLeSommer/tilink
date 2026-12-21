"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import {
  clampShopPage,
  getShopPageLayout,
  paginateShopProducts,
} from "@/features/home/widgets/shop/pagination";
import { ShopProductTile } from "@/features/home/widgets/shop/ShopProductTile";
import type { ShopWidgetData } from "@/features/home/widgets/shop/types";
import { Button } from "@/shared/components/ui/button";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

export type ShopWidgetProps = WidgetBodyProps<ShopWidgetData>;

const COLUMNS_CLASS: Record<number, string> = {
  2: "grid-cols-[repeat(2,minmax(0,1fr))]",
  4: "grid-cols-[repeat(4,minmax(0,1fr))]",
};

const ROWS_CLASS: Record<number, string> = {
  1: "grid-rows-[repeat(1,minmax(0,1fr))]",
  2: "grid-rows-[repeat(2,minmax(0,1fr))]",
  4: "grid-rows-[repeat(4,minmax(0,1fr))]",
};

export default function ShopWidget({
  widget,
  size,
  editing,
  onFocus,
  onOpenOverlay,
}: ShopWidgetProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const products = widget.products;
  const layout = getShopPageLayout(size);
  const pages = paginateShopProducts(products, size);
  const pageCount = pages.length;
  const [currentPage, setCurrentPage] = useState(0);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const clamped = clampShopPage(currentPage, products.length, size);

    if (clamped === currentPage) {
      return;
    }

    setCurrentPage(clamped);

    if (scroller) {
      scroller.scrollTo({
        left: clamped * scroller.clientWidth,
        behavior: "auto",
      });
    }
  }, [currentPage, products.length, scroller, size]);

  useEffect(() => {
    if (!scroller) {
      return;
    }

    const update = () => {
      if (scroller.clientWidth <= 0) {
        return;
      }

      const next = clampShopPage(
        Math.round(scroller.scrollLeft / scroller.clientWidth),
        products.length,
        size,
      );

      setCurrentPage((previous) => (previous === next ? previous : next));
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });

    const observer = new ResizeObserver(update);

    observer.observe(scroller);

    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [products.length, scroller, size]);

  const goToPage = (page: number) => {
    const next = clampShopPage(page, products.length, size);

    setCurrentPage(next);

    if (scroller) {
      scroller.scrollTo({
        left: next * scroller.clientWidth,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  };

  if (products.length === 0) {
    const emptyBody = (
      <>
        <ShoppingBag
          className="size-7 text-surface-foreground"
          strokeWidth={1.8}
        />
        <span className="flex flex-col items-center gap-0.5">
          <span className="text-sm font-semibold text-foreground">
            {t(
              editing
                ? "home.widgets.shop.empty"
                : "home.widgets.shop.addLabel",
            )}
          </span>
          <span className="text-center text-xs text-muted-foreground">
            {t(
              editing
                ? "home.widgets.shop.emptyHint"
                : "home.widgets.shop.visitorEmpty",
            )}
          </span>
        </span>
      </>
    );

    return (
      <div className="relative flex flex-1 overflow-hidden bg-muted/40">
        {editing ? (
          <button
            aria-label={t("home.widgets.shop.addProduct")}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 px-3 select-none focus-visible:outline-none [-webkit-touch-callout:none]"
            data-grid-drag=""
            onClick={() => onOpenOverlay?.()}
            onFocus={onFocus}
            type="button"
          >
            {emptyBody}
          </button>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3">
            {emptyBody}
          </div>
        )}
      </div>
    );
  }

  const columnsClass = COLUMNS_CLASS[layout.columns] ?? COLUMNS_CLASS[2];
  const rowsClass = ROWS_CLASS[layout.rows] ?? ROWS_CLASS[2];

  return (
    <div className="relative flex flex-1 overflow-hidden bg-muted/40">
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          className="flex min-h-0 w-full flex-1 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          ref={setScroller}
        >
          {pages.map((pageProducts, pageIndex) => (
            <div
              className={cn(
                "grid h-full w-full shrink-0 snap-start gap-2 p-2",
                columnsClass,
                rowsClass,
              )}
              data-shop-page={pageIndex}
              key={pageIndex}
            >
              {pageProducts.map((product, offset) => {
                const productIndex = pageIndex * layout.perPage + offset;

                if (editing) {
                  return (
                    <button
                      aria-label={t("home.widgets.shop.editProducts")}
                      className="block h-full w-full cursor-pointer select-none rounded-xl text-left focus-visible:outline-none [-webkit-touch-callout:none]"
                      data-grid-drag=""
                      data-shop-tile=""
                      draggable={false}
                      key={productIndex}
                      onClick={() => onOpenOverlay?.(productIndex)}
                      onFocus={onFocus}
                      type="button"
                    >
                      <ShopProductTile editing product={product} />
                    </button>
                  );
                }

                if (product.soldOut) {
                  return (
                    <div className="block h-full w-full" key={productIndex}>
                      <ShopProductTile product={product} />
                    </div>
                  );
                }

                return (
                  <a
                    className="block h-full w-full transition active:opacity-60"
                    draggable={false}
                    href={product.url}
                    key={productIndex}
                    onFocus={onFocus}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <ShopProductTile product={product} />
                  </a>
                );
              })}
            </div>
          ))}
        </div>

        {pageCount > 1 ? (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-1.5 z-10 flex justify-center px-8">
              <div className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-black/55 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {pages.map((_, pageIndex) => (
                  <button
                    aria-current={
                      pageIndex === currentPage ? "true" : undefined
                    }
                    aria-label={t("home.widgets.shop.goToPage", {
                      index: pageIndex + 1,
                    })}
                    className="flex size-6 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    key={pageIndex}
                    onClick={() => goToPage(pageIndex)}
                    type="button"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-2 rounded-full transition",
                        pageIndex === currentPage ? "bg-white" : "bg-white/50",
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <Button
              aria-label={t("home.widgets.shop.previousPage")}
              className="absolute left-1 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 hover:text-white"
              disabled={currentPage === 0}
              onClick={() => goToPage(currentPage - 1)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ChevronLeft />
            </Button>
            <Button
              aria-label={t("home.widgets.shop.nextPage")}
              className="absolute right-1 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 hover:text-white"
              disabled={currentPage === pageCount - 1}
              onClick={() => goToPage(currentPage + 1)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ChevronRight />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
