"use client";

import {
  DndContext,
  DragOverlay,
  getClientRect,
  useDraggable,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DropAnimation,
  type MeasuringConfiguration,
  type SensorDescriptor,
  type SensorOptions,
} from "@dnd-kit/core";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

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
  dragDisabled: boolean;
};

function DraggableGridCard({ dragDisabled, ...props }: DraggableGridCardProps) {
  const { listeners, setNodeRef } = useDraggable({
    id: props.card.id,
    disabled: dragDisabled,
  });

  return (
    <GridCard
      {...props}
      cardRef={setNodeRef}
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
      autoScroll={false}
      measuring={GRID_MEASURING}
      onDragCancel={drag.onDragCancel}
      onDragEnd={drag.onDragEnd}
      onDragMove={drag.onDragMove}
      onDragStart={drag.onDragStart}
      sensors={drag.sensors}
    >
      <div
        className={`relative${showOnboarding ? " pointer-events-none" : ""}`}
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

          return (
            <DraggableGridCard
              accentIndex={accentIndex}
              key={card.id}
              active={isEditing && card.id === editor.activeCardId}
              card={card}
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
              widget={getWidget(widgets.widgets, card.id)}
              width={rect.width}
              x={rect.x}
              y={rect.y}
            />
          );
        })}

        {showToolbar && activeCard && activeWidget && activeRect ? (
          <WidgetToolbar
            key={activeCard.id}
            card={activeCard}
            onChange={(next) => updateWidget(activeCard.id, next)}
            onOpenOverlay={() => editor.handleOpenOverlay(activeCard.id)}
            onPressDelete={() => editor.handleRequestDelete(activeCard.id)}
            onRequestFocusUrl={editor.handlePressLink}
            onResize={(size) => setCardSize(activeCard.id, size)}
            width={toolbarWidth}
            widget={activeWidget}
            x={toolbarX}
            y={toolbarY}
          />
        ) : null}
      </div>

      {portalTarget ? createPortal(overlay, portalTarget) : overlay}
    </DndContext>
  );
}
