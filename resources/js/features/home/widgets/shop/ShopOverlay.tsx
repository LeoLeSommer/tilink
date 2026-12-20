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
import { SHOP_MAX_PRODUCTS } from "@/features/home/widgets/shop/price";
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
};

function toItems(products: ShopProduct[]): ShopOverlayItem[] {
  return products.map((product, index) => ({
    id: index,
    persisted: product,
    draft: product,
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
  onDraftChange: (id: number, product: ShopProduct) => void;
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
  onDraftChange,
  onMove,
  onRemove,
}: SortableShopItemProps) {
  const { t } = useTranslation();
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
        "relative flex aspect-square w-40 shrink-0 flex-col overflow-hidden rounded-2xl bg-muted transition-opacity duration-200 sm:w-44",
        isDragging
          ? "opacity-35 ring-2 ring-primary/50"
          : selected
            ? "ring-2 ring-primary"
            : "ring-2 ring-transparent",
        isDraft && "border-2 border-dashed border-primary/50 opacity-80",
      )}
      data-shop-draft={isDraft ? "true" : undefined}
      data-shop-index={position}
      ref={setNodeRef}
      style={style}
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {selected ? (
          <ShopProductTile
            editing
            onChange={(next) => onDraftChange(item.id, next)}
            product={product}
            tone="strip"
          />
        ) : (
          <button
            aria-label={t("home.widgets.shop.editProducts")}
            className="block h-full w-full cursor-pointer text-left focus-visible:outline-none"
            onClick={() => onSelect(item.id)}
            type="button"
          >
            <ShopProductTile product={product} tone="strip" />
          </button>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-1 bg-gradient-to-t from-black/85 via-black/65 to-black/45 p-1.5">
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
    </li>
  );
}

export default function ShopOverlay({
  widget,
  onChange,
  onClose,
}: WidgetOverlayProps<ShopWidgetData>) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [items, setItems] = useState<ShopOverlayItem[]>(() =>
    toItems(widget.products),
  );
  const nextItemId = useRef(items.length);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [fadeLeft, setFadeLeft] = useState(false);
  const [fadeRight, setFadeRight] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const previousCountRef = useRef(items.length);
  const isFull = items.length >= SHOP_MAX_PRODUCTS;
  const selectedItem = items.find((item) => item.id === selectedId) ?? null;
  const activeItem = items.find((item) => item.id === activeId) ?? null;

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
        behavior: "smooth",
        block: "nearest",
        inline: "end",
      });
    }

    previousCountRef.current = items.length;
  }, [items.length]);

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

  const commit = (nextItems: ShopOverlayItem[]) => {
    const products = committedProducts(nextItems);

    if (sameProducts(products, committedProducts(items))) {
      return;
    }

    onChange({ ...widget, products });
  };

  const handleDraftChange = (id: number, nextDraft: ShopProduct) => {
    const nextItems = items.map((item) => {
      if (item.id !== id) {
        return item;
      }

      const persisted = isValidShopProduct(nextDraft)
        ? normalizeShopProduct(nextDraft)
        : item.persisted;

      return { ...item, draft: nextDraft, persisted };
    });

    setItems(nextItems);
    commit(nextItems);
  };

  const changeSelection = (nextId: number | null) => {
    if (nextId === selectedId) {
      return;
    }

    const nextItems = items
      .filter((item) => !(item.id === selectedId && item.persisted === null))
      .map((item) => {
        if (item.id === selectedId && item.persisted !== null) {
          return { ...item, draft: item.persisted };
        }

        if (item.id === nextId && item.persisted !== null) {
          return { ...item, draft: item.persisted };
        }

        return item;
      });

    setItems(nextItems);
    setSelectedId(nextId);
  };

  const handleAdd = () => {
    if (isFull) {
      return;
    }

    const baseItems = items
      .filter((item) => !(item.id === selectedId && item.persisted === null))
      .map((item) =>
        item.id === selectedId && item.persisted !== null
          ? { ...item, draft: item.persisted }
          : item,
      );
    const id = nextItemId.current;

    nextItemId.current += 1;
    setItems([
      ...baseItems,
      {
        id,
        persisted: null,
        draft: { title: "", priceCents: 0, url: "", soldOut: false },
      },
    ]);
    setSelectedId(id);
  };

  const handleRemove = (id: number) => {
    const nextItems = items.filter((item) => item.id !== id);

    setItems(nextItems);

    if (selectedId === id) {
      setSelectedId(null);
    }

    commit(nextItems);
  };

  const handleMove = (from: number, to: number) => {
    const nextItems = moveShopProduct(items, from, to);

    if (nextItems === items) {
      return;
    }

    setItems(nextItems);
    commit(nextItems);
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

    const from = items.findIndex((item) => item.id === Number(active.id));
    const to = items.findIndex((item) => item.id === Number(over.id));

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
            <DialogTitle>{t("home.widgets.shop.editorTitle")}</DialogTitle>
            <DialogDescription>
              {t("home.widgets.shop.editorDescription")}
            </DialogDescription>
          </DialogHeader>

          {selectedItem ? (
            <ShopProductToolbar
              key={selectedItem.id}
              onChange={(next) => handleDraftChange(selectedItem.id, next)}
              onClose={() => changeSelection(null)}
              onRemove={() => handleRemove(selectedItem.id)}
              product={selectedItem.draft}
            />
          ) : null}

          <div className="flex min-w-0 items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <div
                className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                ref={setScroller}
              >
                {items.length === 0 ? (
                  <p className="flex min-h-44 items-center justify-center px-3 text-center text-xs text-muted-foreground">
                    {t("home.widgets.shop.emptyHint")}
                  </p>
                ) : (
                  <SortableContext
                    items={items.map((item) => String(item.id))}
                    strategy={horizontalListSortingStrategy}
                  >
                    <ul className="relative flex w-max gap-3" ref={listRef}>
                      {items.map((item, position) => (
                        <SortableShopItem
                          count={items.length}
                          item={item}
                          key={item.id}
                          onDraftChange={handleDraftChange}
                          onMove={handleMove}
                          onRemove={handleRemove}
                          onSelect={(id) => changeSelection(id)}
                          position={position}
                          reducedMotion={reducedMotion}
                          selected={selectedId === item.id}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                )}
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

            <button
              aria-label={t("home.widgets.shop.addProduct")}
              className="flex aspect-square w-40 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-primary/25 bg-popover shadow-md transition hover:scale-[1.02] hover:border-primary/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-44"
              disabled={isFull}
              onClick={handleAdd}
              type="button"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Plus className="size-7" strokeWidth={1.5} />
              </span>
            </button>
          </div>

          <DialogFooter>
            <Button onClick={onClose} type="button">
              {t("home.widgets.shop.done")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
        {activeItem ? (
          <div className="aspect-square w-40 scale-105 rotate-[1.5deg] overflow-hidden rounded-2xl bg-muted shadow-2xl ring-2 ring-primary sm:w-44">
            <ShopProductTile
              product={activeItem.persisted ?? activeItem.draft}
              tone="strip"
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
