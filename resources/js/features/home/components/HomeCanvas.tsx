"use client";

import {
  DndContext,
  DragOverlay,
  getClientRect,
  useDraggable,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DropAnimation,
  type MeasuringConfiguration,
  type ScreenReaderInstructions,
  type SensorDescriptor,
  type SensorOptions,
} from "@dnd-kit/core";
import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import AddWidgetSlot from "@/features/home/components/AddWidgetSlot";
import GridCard, {
  type GridCardProps,
} from "@/features/home/components/GridCard";
import GridPlaceholder from "@/features/home/components/GridPlaceholder";
import {
  getCardRect,
  type CardSize,
  type GridCard as GridCardModel,
  type GridMetrics,
  type Rect,
} from "@/features/home/helpers/gridLayout";
import {
  guardDragListeners,
  type GridDragOverlay,
} from "@/features/home/hooks/useGridDrag";
import type { HomeEditor } from "@/features/home/hooks/useHomeEditor";
import type { GridView } from "@/features/home/hooks/useGridView";
import { getWidgetCardLabel } from "@/features/home/widgets/cardLabel";
import { getWidget } from "@/features/home/widgets/homeWidget";
import WidgetToolbar from "@/features/home/widgets/WidgetToolbar";
import type { HomeWidget, WidgetMap } from "@/features/home/widgets/types";

export type HomeCanvasDrag = {
  previewRect: Rect | null;
  overlay: GridDragOverlay | null;
  liftScale: number;
  isDragging: boolean;
  isSettling: boolean;
  shouldIgnoreClick: () => boolean;
  sensors: SensorDescriptor<SensorOptions>[];
  accessibility: {
    announcements: Announcements;
    screenReaderInstructions: ScreenReaderInstructions;
  };
  dropAnimation: DropAnimation;
  onDragStart: (event: DragStartEvent) => void;
  onDragMove: (event: DragMoveEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  onDragCancel: () => void;
};

export type HomeCanvasEditor = Pick<
  HomeEditor,
  | "activeCardId"
  | "focusUrlRequest"
  | "handleOpenAddMenu"
  | "handleSelectWidget"
  | "handleActivateCard"
  | "handleOpenOverlay"
  | "handlePressLink"
  | "handleRequestDelete"
>;

export type HomeCanvasProps = {
  accents: number;
  drag: HomeCanvasDrag;
  editor: HomeCanvasEditor;
  fitted: {
    fittedFontSizes: Record<string, number>;
    handleWidgetFitted: (cardId: string, fontSize: number) => void;
  };
  grid: {
    cards: GridCardModel[];
    metrics: GridMetrics;
    setCardSize: (cardId: string, size: CardSize) => void;
  };
  isCompact: boolean;
  isEditing: boolean;
  showOnboarding: boolean;
  view: GridView;
  widgets: {
    widgets: WidgetMap;
    updateWidget: (cardId: string, widget: HomeWidget) => void;
  };
};

const GRID_MEASURING: MeasuringConfiguration = {
  draggable: { measure: getClientRect },
};

type DraggableGridCardProps = GridCardProps & {
  cardLabel: string;
  dragDisabled: boolean;
};

function DraggableGridCard({
  cardLabel,
  dragDisabled,
  ...props
}: DraggableGridCardProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: props.card.id,
    data: { label: cardLabel },
    disabled: dragDisabled,
    attributes: {
      role: "group",
      roleDescription: t("home.widgets.common.dragRoleDescription"),
    },
  });

  return (
    <GridCard
      {...props}
      cardLabel={cardLabel}
      cardRef={setNodeRef}
      dragAttributes={props.editing ? attributes : undefined}
      dragListeners={props.editing ? guardDragListeners(listeners) : undefined}
    />
  );
}

export default function HomeCanvas({
  accents,
  drag,
  editor,
  fitted,
  grid,
  isCompact,
  isEditing,
  showOnboarding,
  view,
  widgets,
}: HomeCanvasProps) {
  const { cards, metrics, setCardSize } = grid;
  const { fittedFontSizes, handleWidgetFitted } = fitted;
  const { updateWidget } = widgets;
  const {
    addSlotRect,
    activeCard,
    activeRect,
    activeWidget,
    canvasHeight,
    contentWidth,
    placements,
    showAddSlot,
    showToolbar,
    toolbarWidth,
    toolbarX,
    toolbarY,
  } = view;
  const { t } = useTranslation();
  const overlayCard = drag.overlay?.card ?? null;
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalTarget(document.querySelector<HTMLElement>(".page-theme"));
  }, []);

  const overlay = (
    <DragOverlay dropAnimation={drag.dropAnimation}>
      {overlayCard ? (
        <GridCard
          accentIndex={Number(overlayCard.id.replace("card-", "")) % accents}
          card={overlayCard}
          editing={isEditing}
          height={drag.overlay?.height ?? 0}
          overlay
          overlayScale={drag.liftScale}
          widget={getWidget(widgets.widgets, overlayCard.id)}
          width={drag.overlay?.width ?? 0}
          x={0}
          y={0}
        />
      ) : null}
    </DragOverlay>
  );

  return (
    <DndContext
      accessibility={drag.accessibility}
      autoScroll={false}
      measuring={GRID_MEASURING}
      onDragCancel={drag.onDragCancel}
      onDragEnd={drag.onDragEnd}
      onDragMove={drag.onDragMove}
      onDragStart={drag.onDragStart}
      sensors={drag.sensors}
    >
      <div
        aria-hidden={showOnboarding ? true : undefined}
        className={`relative${showOnboarding ? " pointer-events-none" : ""}`}
        inert={showOnboarding ? true : undefined}
        style={{ width: contentWidth, height: canvasHeight }}
      >
        {drag.previewRect ? <GridPlaceholder rect={drag.previewRect} /> : null}

        {showAddSlot ? (
          <AddWidgetSlot
            compact={isCompact}
            onPressAdd={editor.handleOpenAddMenu}
            onSelect={editor.handleSelectWidget}
            rect={addSlotRect}
          />
        ) : null}

        {cards.map((card) => {
          const placement = placements.get(card.id);

          if (!placement) {
            return null;
          }

          const rect = getCardRect(placement, metrics);
          const accentIndex = Number(card.id.replace("card-", "")) % accents;
          const widget = getWidget(widgets.widgets, card.id);
          const isActiveCard = isEditing && card.id === editor.activeCardId;

          return (
            <Fragment key={card.id}>
              <DraggableGridCard
                accentIndex={accentIndex}
                card={card}
                cardLabel={getWidgetCardLabel(widget, t)}
                active={isActiveCard}
                disabled={drag.isDragging || drag.isSettling}
                dragDisabled={!isEditing || drag.isDragging || drag.isSettling}
                editing={isEditing}
                focusUrlRequest={
                  editor.focusUrlRequest?.cardId === card.id
                    ? editor.focusUrlRequest.token
                    : undefined
                }
                ghost={overlayCard?.id === card.id}
                height={rect.height}
                initialWidgetFontSize={fittedFontSizes[card.id]}
                onChangeWidget={(next) => updateWidget(card.id, next)}
                onClickShouldIgnore={drag.shouldIgnoreClick}
                onActivate={editor.handleActivateCard}
                onOpenOverlay={editor.handleOpenOverlay}
                onWidgetFitted={(fontSize) =>
                  handleWidgetFitted(card.id, fontSize)
                }
                widget={widget}
                width={rect.width}
                x={rect.x}
                y={rect.y}
              />

              {isActiveCard &&
              showToolbar &&
              activeCard &&
              activeWidget &&
              activeRect ? (
                <WidgetToolbar
                  card={activeCard}
                  onChange={(next) => updateWidget(activeCard.id, next)}
                  onOpenOverlay={() => editor.handleOpenOverlay(activeCard.id)}
                  onPressDelete={() =>
                    editor.handleRequestDelete(activeCard.id)
                  }
                  onRequestFocusUrl={editor.handlePressLink}
                  onResize={(size) => setCardSize(activeCard.id, size)}
                  width={toolbarWidth}
                  widget={activeWidget}
                  x={toolbarX}
                  y={toolbarY}
                />
              ) : null}
            </Fragment>
          );
        })}
      </div>

      {portalTarget ? createPortal(overlay, portalTarget) : overlay}
    </DndContext>
  );
}
