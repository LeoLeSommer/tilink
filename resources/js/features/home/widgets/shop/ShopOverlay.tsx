"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  defaultAnimateLayoutChanges,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "cn";
import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useTranslation } from "react-i18next";

import type { WidgetOverlayProps } from "@/features/home/widgets/definition";
import { moveShopProduct } from "@/features/home/widgets/shop/pagination";
import { pickShopImageAsync } from "@/features/home/widgets/shop/picker";
import {
  formatPriceCents,
  SHOP_MAX_PRODUCTS,
} from "@/features/home/widgets/shop/price";
import {
  ShopProductFields,
  type ShopProductTouched,
} from "@/features/home/widgets/shop/ShopProductFields";
import { ShopProductVisual } from "@/features/home/widgets/shop/ShopProductTile";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import {
  isSameShopProduct,
  isValidShopProduct,
  normalizeShopProduct,
} from "@/features/home/widgets/shop/validation";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

const SORT_DURATION_MS = 220;
const MOUSE_ACTIVATION_DISTANCE = 6;

type ShopOverlayItem = {
  id: number;
  persisted: ShopProduct | null;
  draft: ShopProduct;
  touched: ShopProductTouched;
};

function toItems(products: ShopProduct[]): ShopOverlayItem[] {
  return products.map((product, index) => ({
    id: index,
    persisted: product,
    draft: product,
    touched: { title: false, url: false },
  }));
}

function committedProducts(items: ShopOverlayItem[]): ShopProduct[] {
  return items.flatMap((item) =>
    item.persisted === null ? [] : [item.persisted],
  );
}

function sameProducts(first: ShopProduct[], second: ShopProduct[]): boolean {
  return (
    first.length === second.length &&
    first.every((product, index) => {
      const other = second[index];

      return other !== undefined && isSameShopProduct(product, other);
    })
  );
}

type SortableShopItemProps = {
  item: ShopOverlayItem;
  position: number;
  count: number;
  selected: boolean;
  reducedMotion: boolean;
  onSelect: (id: number) => void;
  onPickImage: (id: number) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (id: number) => void;
};

function SortableShopItem({
  item,
  position,
  count,
  selected,
  reducedMotion,
  onSelect,
  onPickImage,
  onMove,
  onRemove,
}: SortableShopItemProps) {
  const { t, i18n } = useTranslation();
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: String(item.id),
    animateLayoutChanges: reducedMotion
      ? () => false
      : defaultAnimateLayoutChanges,
    transition: reducedMotion
      ? null
      : {
          duration: SORT_DURATION_MS,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
  });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };
  const isDraft = item.persisted === null;
  const product = selected ? item.draft : (item.persisted ?? item.draft);

  return (
    <li
      className={cn(
        "relative aspect-square w-40 shrink-0 overflow-hidden rounded-2xl bg-muted ring-2 transition-opacity duration-200 sm:w-44",
        isDragging
          ? "opacity-35 ring-primary/50"
          : selected
            ? "ring-primary"
            : "ring-transparent",
        isDraft && "border-2 border-dashed border-primary/50",
      )}
      data-shop-draft={isDraft ? "true" : undefined}
      data-shop-index={position}
      ref={setNodeRef}
      style={style}
    >
      <ShopProductVisual muted={product.soldOut} product={product} />
      {selected ? (
        <button
          aria-label={t("home.widgets.shop.chooseImage")}
          className="group/image absolute inset-0 block h-full w-full cursor-pointer overflow-hidden focus-visible:outline-none"
          onClick={() => onPickImage(item.id)}
          type="button"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-hover/image:bg-black/35"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <Upload
              className="size-5 text-white opacity-0 transition-opacity duration-200 group-hover/image:opacity-100"
              strokeWidth={1.8}
            />
          </span>
          <span
            aria-hidden
            className="pointer-events-none absolute right-1.5 top-1.5 z-10 flex size-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md"
          >
            <Upload className="size-3" />
          </span>
        </button>
      ) : (
        <button
          aria-label={t("home.widgets.shop.editProducts")}
          className="absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-none"
          onClick={() => onSelect(item.id)}
          type="button"
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-0.5 bg-gradient-to-t from-black/85 via-black/60 to-transparent p-2 pt-8 text-white">
        <div className="flex min-h-4 items-center justify-between gap-1">
          <span className="flex min-w-5 items-center justify-center rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {position + 1}
          </span>
          {product.soldOut ? (
            <span className="rounded-full bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {t("home.widgets.shop.soldOutBadge")}
            </span>
          ) : null}
        </div>
        <span className="line-clamp-1 text-xs font-semibold">
          {product.title}
        </span>
        <span className="text-xs font-bold">
          {formatPriceCents(product.priceCents, i18n.language)}
        </span>
        <div className="pointer-events-auto flex items-center justify-between gap-0.5">
          <button
            {...attributes}
            {...listeners}
            aria-label={t("home.widgets.shop.dragProduct")}
            className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg bg-black/40 text-white transition hover:bg-black/60 active:cursor-grabbing active:scale-95"
            ref={setActivatorNodeRef}
            type="button"
          >
            <GripVertical className="size-4" />
          </button>
          <div className="flex items-center gap-0.5">
            <Button
              aria-label={t("home.widgets.shop.moveProductLeft")}
              className="text-white hover:bg-black/50 hover:text-white"
              disabled={position === 0}
              onClick={() => onMove(position, position - 1)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ArrowLeft />
            </Button>
            <Button
              aria-label={t("home.widgets.shop.moveProductRight")}
              className="text-white hover:bg-black/50 hover:text-white"
              disabled={position === count - 1}
              onClick={() => onMove(position, position + 1)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ArrowRight />
            </Button>
            <Button
              aria-label={t("home.widgets.shop.removeProduct")}
              className="text-white hover:bg-black/50 hover:text-white"
              onClick={() => onRemove(item.id)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function ShopOverlay({
  widget,
  onChange,
  onClose,
  initialSelection,
}: WidgetOverlayProps<ShopWidgetData>) {
  const { t, i18n } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [items, setItems] = useState<ShopOverlayItem[]>(() =>
    toItems(widget.products),
  );
  const itemsRef = useRef(items);
  const nextItemId = useRef(items.length);
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (
      typeof initialSelection === "number" &&
      Number.isInteger(initialSelection) &&
      initialSelection >= 0 &&
      initialSelection < items.length
    ) {
      return items[initialSelection]?.id ?? null;
    }

    return items[0]?.id ?? null;
  });
  const listRef = useRef<HTMLUListElement | null>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [fadeLeft, setFadeLeft] = useState(false);
  const [fadeRight, setFadeRight] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const previousCountRef = useRef(items.length);
  const isFull = items.length >= SHOP_MAX_PRODUCTS;
  const selectedItem = items.find((item) => item.id === selectedId) ?? null;
  const activeItem = items.find((item) => item.id === activeId) ?? null;
  const activeProduct = activeItem
    ? (activeItem.persisted ?? activeItem.draft)
    : null;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: MOUSE_ACTIVATION_DISTANCE },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    if (items.length > previousCountRef.current) {
      const lastIndex = items.length - 1;
      const target = listRef.current?.querySelector<HTMLElement>(
        `[data-shop-index="${lastIndex}"]`,
      );

      target?.scrollIntoView?.({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
        inline: "end",
      });
    }

    previousCountRef.current = items.length;
  }, [items.length, reducedMotion]);

  useLayoutEffect(() => {
    if (!scroller) {
      return;
    }

    const update = () => {
      setFadeLeft(scroller.scrollLeft > 1);
      setFadeRight(
        scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1,
      );
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });

    const observer = new ResizeObserver(update);

    observer.observe(scroller);

    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [items.length, scroller]);

  const applyItems = (previous: ShopOverlayItem[], next: ShopOverlayItem[]) => {
    itemsRef.current = next;
    setItems(next);

    const before = committedProducts(previous);
    const after = committedProducts(next);

    if (!sameProducts(after, before)) {
      onChange({ ...widget, products: after });
    }
  };

  const handleDraftChange = (id: number, nextDraft: ShopProduct) => {
    const previous = itemsRef.current;
    const next = previous.map((item) => {
      if (item.id !== id) {
        return item;
      }

      const persisted = isValidShopProduct(nextDraft)
        ? normalizeShopProduct(nextDraft)
        : item.persisted;

      return { ...item, draft: nextDraft, persisted };
    });

    applyItems(previous, next);
  };

  const markTouched = (id: number, field: keyof ShopProductTouched) => {
    const previous = itemsRef.current;
    const next = previous.map((item) =>
      item.id === id
        ? { ...item, touched: { ...item.touched, [field]: true } }
        : item,
    );

    itemsRef.current = next;
    setItems(next);
  };

  const handlePickImage = async (id: number) => {
    try {
      const uri = await pickShopImageAsync();

      if (uri === null) {
        return;
      }

      const current = itemsRef.current.find((item) => item.id === id);

      if (!current) {
        return;
      }

      handleDraftChange(id, { ...current.draft, image: uri });
    } catch {
      // Keep the current image when the picker cannot open.
    }
  };

  const changeSelection = (nextId: number) => {
    if (nextId === selectedId) {
      return;
    }

    const previous = itemsRef.current;
    const next = previous.map((item) => {
      if (item.id === selectedId && item.persisted !== null) {
        return {
          ...item,
          draft: item.persisted,
          touched: { title: false, url: false },
        };
      }

      if (item.id === nextId && item.persisted !== null) {
        return {
          ...item,
          draft: item.persisted,
          touched: { title: false, url: false },
        };
      }

      return item;
    });

    itemsRef.current = next;
    setItems(next);
    setSelectedId(nextId);
  };

  const handleAdd = () => {
    if (isFull) {
      return;
    }

    const previous = itemsRef.current;
    const baseItems = previous.map((item) =>
      item.id === selectedId && item.persisted !== null
        ? {
            ...item,
            draft: item.persisted,
            touched: { title: false, url: false },
          }
        : item,
    );
    const id = nextItemId.current;

    nextItemId.current += 1;

    const next: ShopOverlayItem[] = [
      ...baseItems,
      {
        id,
        persisted: null,
        draft: { title: "", priceCents: 0, url: "", soldOut: false },
        touched: { title: false, url: false },
      },
    ];

    itemsRef.current = next;
    setItems(next);
    setSelectedId(id);
  };

  const handleRemove = (id: number) => {
    const previous = itemsRef.current;
    const index = previous.findIndex((item) => item.id === id);

    if (index < 0) {
      return;
    }

    const next = previous.filter((item) => item.id !== id);

    itemsRef.current = next;
    setItems(next);

    if (selectedId === id) {
      const fallback = next[Math.min(index, next.length - 1)] ?? null;

      setSelectedId(fallback?.id ?? null);
    }

    const before = committedProducts(previous);
    const after = committedProducts(next);

    if (!sameProducts(after, before)) {
      onChange({ ...widget, products: after });
    }
  };

  const handleMove = (from: number, to: number) => {
    const previous = itemsRef.current;
    const next = moveShopProduct(previous, from, to);

    if (next === previous) {
      return;
    }

    applyItems(previous, next);
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(Number(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);

    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const current = itemsRef.current;
    const from = current.findIndex((item) => item.id === Number(active.id));
    const to = current.findIndex((item) => item.id === Number(over.id));

    if (from < 0 || to < 0) {
      return;
    }

    handleMove(from, to);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
      onDragStart={handleDragStart}
      sensors={sensors}
    >
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
          showCloseButton={false}
        >
          <DialogHeader>
            <div className="flex items-baseline justify-between gap-2">
              <DialogTitle>{t("home.widgets.shop.editorTitle")}</DialogTitle>
              <span className="shrink-0 text-xs text-muted-foreground">
                {t("home.widgets.shop.productCount", {
                  count: items.length,
                  max: SHOP_MAX_PRODUCTS,
                })}
              </span>
            </div>
            <DialogDescription>
              {t("home.widgets.shop.editorDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="relative min-w-0">
            <div
              className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              data-shop-strip=""
              ref={setScroller}
            >
              <div className="flex w-max gap-3">
                {items.length === 0 ? (
                  <p className="flex min-h-44 w-56 items-center justify-center px-3 text-center text-xs text-muted-foreground">
                    {t("home.widgets.shop.overlayEmpty")}
                  </p>
                ) : (
                  <SortableContext
                    items={items.map((item) => String(item.id))}
                    strategy={horizontalListSortingStrategy}
                  >
                    <ul className="relative flex gap-3" ref={listRef}>
                      {items.map((item, position) => (
                        <SortableShopItem
                          count={items.length}
                          item={item}
                          key={item.id}
                          onMove={handleMove}
                          onPickImage={(id) => void handlePickImage(id)}
                          onRemove={handleRemove}
                          onSelect={changeSelection}
                          position={position}
                          reducedMotion={reducedMotion}
                          selected={selectedId === item.id}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                )}

                <button
                  aria-label={t("home.widgets.shop.addProduct")}
                  className="flex aspect-square w-40 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/25 bg-popover transition hover:scale-[1.02] hover:border-primary/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-44"
                  disabled={isFull}
                  onClick={handleAdd}
                  type="button"
                >
                  <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Plus className="size-7" strokeWidth={1.5} />
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("home.widgets.shop.addProduct")}
                  </span>
                </button>
              </div>
            </div>
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-popover to-transparent transition-opacity duration-200",
                fadeLeft ? "opacity-100" : "opacity-0",
              )}
            />
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-popover to-transparent transition-opacity duration-200",
                fadeRight ? "opacity-100" : "opacity-0",
              )}
            />
          </div>

          {selectedItem ? (
            <section className="border-t border-border pt-4">
              <ShopProductFields
                key={selectedItem.id}
                onChange={(next) => handleDraftChange(selectedItem.id, next)}
                onRemove={() => handleRemove(selectedItem.id)}
                onTouch={(field) => markTouched(selectedItem.id, field)}
                product={selectedItem.draft}
                touched={selectedItem.touched}
              />
            </section>
          ) : null}

          <DialogFooter>
            <Button onClick={onClose} type="button">
              {t("home.widgets.shop.done")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
        {activeProduct ? (
          <div className="relative aspect-square w-40 scale-105 rotate-[1.5deg] overflow-hidden rounded-2xl bg-muted shadow-2xl ring-2 ring-primary sm:w-44">
            <ShopProductVisual
              muted={activeProduct.soldOut}
              product={activeProduct}
            />
            <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-0.5 bg-gradient-to-t from-black/85 via-black/60 to-transparent p-2 pt-8 text-white">
              <span className="line-clamp-1 text-xs font-semibold">
                {activeProduct.title}
              </span>
              <span className="text-xs font-bold">
                {formatPriceCents(activeProduct.priceCents, i18n.language)}
              </span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
