"use client";

import { cn } from "cn";
import { ShoppingBag } from "lucide-react";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import {
  clampShopPage,
  getShopPageLayout,
  paginateShopProducts,
} from "@/features/home/widgets/shop/pagination";
import {
  ShopProductTile,
  ShopProductToolbar,
} from "@/features/home/widgets/shop/ShopProductEditor";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import {
  isSameShopProduct,
  isValidShopProduct,
  normalizeShopProduct,
} from "@/features/home/widgets/shop/validation";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

export type ShopWidgetProps = WidgetBodyProps<ShopWidgetData>;

export default function ShopWidget({
  widget,
  size,
  editing,
  onChange,
  onFocus,
  onOpenOverlay,
}: ShopWidgetProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const products = widget.products;
  const layout = getShopPageLayout(size);
  const pages = paginateShopProducts(products, size);
  const pageCount = pages.length;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<ShopProduct | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!editing) {
      setSelectedIndex(null);
      setDraft(null);
    }
  }, [editing]);

  useEffect(() => {
    if (selectedIndex === null) {
      return;
    }

    if (selectedIndex >= products.length) {
      setSelectedIndex(null);
      setDraft(null);
    }
  }, [products.length, selectedIndex]);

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

  useEffect(() => {
    if (!editing || selectedIndex === null) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedIndex(null);
        setDraft(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editing, selectedIndex]);

  const deselect = () => {
    setSelectedIndex(null);
    setDraft(null);
  };

  const selectProduct = (index: number) => {
    const product = products[index];

    if (product === undefined) {
      return;
    }

    setSelectedIndex(index);
    setDraft(product);
  };

  const handleDraftChange = (nextDraft: ShopProduct) => {
    if (selectedIndex === null) {
      return;
    }

    const current = products[selectedIndex];

    setDraft(nextDraft);

    if (current === undefined || !isValidShopProduct(nextDraft)) {
      return;
    }

    const normalized = normalizeShopProduct(nextDraft);

    if (isSameShopProduct(normalized, current)) {
      return;
    }

    onChange({
      ...widget,
      products: products.map((product, index) =>
        index === selectedIndex ? normalized : product,
      ),
    });
  };

  const handleRemoveSelected = () => {
    if (selectedIndex === null) {
      return;
    }

    const index = selectedIndex;

    deselect();
    onChange({
      ...widget,
      products: products.filter((_, productIndex) => productIndex !== index),
    });
  };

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

  const handleBackgroundClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!editing || selectedIndex === null) {
      return;
    }

    const target = event.target;

    if (
      target instanceof Element &&
      target.closest("[data-shop-tile], [data-shop-product-toolbar]")
    ) {
      return;
    }

    deselect();
  };

  const emptyBody = (
    <>
      <ShoppingBag
        className="size-7 text-surface-foreground"
        strokeWidth={1.8}
      />
      <span className="flex flex-col items-center gap-0.5">
        <span className="text-sm font-semibold text-foreground">
          {t("home.widgets.shop.empty")}
        </span>
        <span className="text-center text-xs text-muted-foreground">
          {t("home.widgets.shop.emptyHint")}
        </span>
      </span>
    </>
  );

  let content: ReactNode;

  if (products.length === 0) {
    content = editing ? (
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
    );
  } else {
    const columnsClass =
      layout.columns === 2
        ? "grid-cols-[repeat(2,minmax(0,1fr))]"
        : "grid-cols-[repeat(4,minmax(0,1fr))]";
    const rowsClass =
      layout.rows === 1
        ? "grid-rows-[repeat(1,minmax(0,1fr))]"
        : "grid-rows-[repeat(2,minmax(0,1fr))]";

    content = (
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

                if (editing && selectedIndex === productIndex) {
                  return (
                    <div
                      className="relative h-full w-full overflow-hidden rounded-xl ring-2 ring-primary"
                      data-grid-drag=""
                      data-shop-tile=""
                      draggable={false}
                      key={productIndex}
                    >
                      <ShopProductTile
                        editing
                        onChange={handleDraftChange}
                        product={draft ?? product}
                      />
                    </div>
                  );
                }

                if (editing) {
                  return (
                    <button
                      aria-label={t("home.widgets.shop.editProducts")}
                      className="block h-full w-full cursor-pointer select-none rounded-xl text-left focus-visible:outline-none [-webkit-touch-callout:none]"
                      data-grid-drag=""
                      data-shop-tile=""
                      draggable={false}
                      key={productIndex}
                      onClick={() => selectProduct(productIndex)}
                      onFocus={onFocus}
                      type="button"
                    >
                      <ShopProductTile product={product} />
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
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-2 pb-1">
            <div className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto rounded-full bg-black/55 px-2 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {pages.map((_, pageIndex) => (
                <button
                  aria-current={pageIndex === currentPage ? "true" : undefined}
                  aria-label={t("home.widgets.shop.goToPage", {
                    index: pageIndex + 1,
                  })}
                  className={cn(
                    "size-2.5 shrink-0 rounded-full transition",
                    pageIndex === currentPage
                      ? "bg-white"
                      : "bg-white/50 hover:bg-white/75",
                  )}
                  key={pageIndex}
                  onClick={() => goToPage(pageIndex)}
                  type="button"
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className="relative flex flex-1 overflow-hidden bg-muted/40"
      onClick={handleBackgroundClick}
    >
      {content}

      {editing && selectedIndex !== null && draft !== null ? (
        <ShopProductToolbar
          className="absolute inset-x-2 top-2 z-20"
          key={selectedIndex}
          onChange={handleDraftChange}
          onClose={deselect}
          onRemove={handleRemoveSelected}
          product={draft}
        />
      ) : null}
    </div>
  );
}
