"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { Plus, RotateCcw } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { resolveLandingCta } from "../helpers/cta";
import {
  canPlaceWidget,
  cycleWidgetSize,
  getPlaygroundRowCount,
  getPlaygroundSpan,
  isPlaygroundFull,
  moveWidget,
  PLAYGROUND_COLUMNS,
  PLAYGROUND_WIDGET_TYPES,
  removeWidget,
  addWidget,
  createInitialState,
  resetState,
  type PlaygroundCell,
  type PlaygroundState,
  type PlaygroundWidget,
  type PlaygroundWidgetType,
} from "../helpers/playground";
import { LandingButton, LandingSectionHeading } from "./chrome";
import PlaygroundCard from "./PlaygroundCard";
import PlaygroundGlyph from "./PlaygroundGlyph";

const DRAG_ACTIVATION_DISTANCE = 6;

type DragPreview = {
  cell: PlaygroundCell;
  valid: boolean;
  widgetId: string;
};

export default function WidgetPlayground({
  dashboardHref,
}: {
  dashboardHref: string | null;
}) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const addMenuRef = useRef<HTMLDetailsElement | null>(null);
  const [state, setState] = useState<PlaygroundState>(createInitialState);
  const [preview, setPreview] = useState<DragPreview | null>(null);
  const full = isPlaygroundFull(state);

  const coordinateGetter = useCallback<KeyboardCoordinateGetter>(
    (event, { currentCoordinates }) => {
      const step = getGridStep(gridRef.current);

      if (!step) {
        return undefined;
      }

      const delta = arrowDelta(event, step);

      if (!delta) {
        return undefined;
      }

      event.preventDefault();

      return {
        x: currentCoordinates.x + delta.x,
        y: currentCoordinates.y + delta.y,
      };
    },
    [],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE },
    }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  );

  const handleDragMove = (event: DragMoveEvent) => {
    const widgetId = String(event.active.id);
    const step = getGridStep(gridRef.current);
    const widget = state.widgets.find((entry) => entry.id === widgetId);

    if (!step || !widget) {
      return;
    }

    const cell = offsetCell(widget, event.delta, step);
    const next: DragPreview = {
      cell,
      valid: canPlaceWidget(state, widgetId, cell, widget.size),
      widgetId,
    };

    setPreview((current) =>
      current &&
      current.widgetId === next.widgetId &&
      current.cell.x === next.cell.x &&
      current.cell.y === next.cell.y &&
      current.valid === next.valid
        ? current
        : next,
    );
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const widgetId = String(event.active.id);
    const step = getGridStep(gridRef.current);
    const delta = event.delta;

    setPreview(null);

    if (!step) {
      return;
    }

    setState((current) => {
      const widget = current.widgets.find((entry) => entry.id === widgetId);

      if (!widget) {
        return current;
      }

      return moveWidget(current, widgetId, offsetCell(widget, delta, step));
    });
  };

  const handleAdd = (type: PlaygroundWidgetType) => {
    if (addMenuRef.current) {
      addMenuRef.current.open = false;
    }

    setState((current) => addWidget(current, type));
  };

  const handleResize = (id: string) => {
    setState((current) => cycleWidgetSize(current, id));
  };

  const handleRemove = (id: string) => {
    setState((current) => removeWidget(current, id));
  };

  const handleReset = () => {
    setPreview(null);
    setState(resetState());
  };

  const rows = getPlaygroundRowCount(state.widgets);
  const cells = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < PLAYGROUND_COLUMNS; x += 1) {
      cells.push({ x, y });
    }
  }

  const previewWidget = preview
    ? state.widgets.find((widget) => widget.id === preview.widgetId)
    : undefined;
  const previewSpan = previewWidget
    ? getPlaygroundSpan(previewWidget.size)
    : null;
  const showTarget =
    preview &&
    previewSpan &&
    preview.cell.x >= 0 &&
    preview.cell.y >= 0 &&
    preview.cell.x + previewSpan.width <= PLAYGROUND_COLUMNS;

  return (
    <section
      aria-labelledby="landing-playground-title"
      className="landing-section landing-playground"
      data-landing-playground="true"
    >
      <div className="landing-shell">
        <LandingSectionHeading
          description={t("landing.playground.description")}
          id="landing-playground-title"
          title={t("landing.playground.title")}
        />
        <div className="landing-pg-shell">
          <div className="landing-pg-toolbar">
            <details className="landing-pg-add" ref={addMenuRef}>
              <summary className="landing-pg-add-toggle">
                <Plus aria-hidden="true" />
                {t("landing.playground.add")}
              </summary>
              <ul
                aria-label={t("landing.playground.add")}
                className="landing-pg-add-menu"
              >
                {PLAYGROUND_WIDGET_TYPES.map((type) => (
                  <li key={type}>
                    <button
                      className="landing-pg-add-item"
                      data-landing-playground-add={type}
                      disabled={full}
                      onClick={() => handleAdd(type)}
                      type="button"
                    >
                      <PlaygroundGlyph type={type} />
                      {t(`home.widgets.${type}.addLabel`)}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
            <button
              className="landing-pg-reset"
              onClick={handleReset}
              type="button"
            >
              <RotateCcw aria-hidden="true" />
              {t("landing.playground.reset")}
            </button>
            {full ? (
              <p className="landing-pg-full" role="status">
                {t("landing.playground.full")}
              </p>
            ) : null}
          </div>

          <DndContext
            autoScroll={false}
            id="landing-playground"
            onDragCancel={() => setPreview(null)}
            onDragEnd={handleDragEnd}
            onDragMove={handleDragMove}
            sensors={sensors}
          >
            <div className="landing-pg-canvas">
              <div
                aria-label={t("landing.playground.gridLabel")}
                className="landing-pg-grid"
                ref={gridRef}
                role="group"
              >
                {cells.map((cell) => (
                  <i
                    aria-hidden="true"
                    className="landing-pg-cell"
                    data-landing-pg-cell={`${cell.x},${cell.y}`}
                    key={`${cell.x},${cell.y}`}
                    style={{
                      gridColumn: cell.x + 1,
                      gridRow: cell.y + 1,
                    }}
                  />
                ))}
                {showTarget ? (
                  <div
                    aria-hidden="true"
                    className={`landing-pg-target${
                      preview.valid ? "" : " landing-pg-target-reject"
                    }`}
                    style={{
                      gridColumn: `${preview.cell.x + 1} / span ${previewSpan.width}`,
                      gridRow: `${preview.cell.y + 1} / span ${previewSpan.height}`,
                    }}
                  />
                ) : null}
                {state.widgets.map((widget) => (
                  <PlaygroundCard
                    key={widget.id}
                    label={t(`home.widgets.${widget.type}.addLabel`)}
                    onRemove={handleRemove}
                    onResize={handleResize}
                    sizeLabel={widget.size.replace("x", "×")}
                    widget={widget}
                  />
                ))}
              </div>
            </div>
          </DndContext>

          <div className="landing-pg-foot">
            <p className="landing-pg-note">{t("landing.playground.note")}</p>
            <LandingButton arrow compact href={cta.href}>
              {t(cta.labelKey)}
            </LandingButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function getGridStep(
  grid: HTMLElement | null,
): { x: number; y: number } | null {
  if (!grid) {
    return null;
  }

  const probe = grid.querySelector<HTMLElement>('[data-landing-pg-cell="0,0"]');

  if (!probe) {
    return null;
  }

  const rect = probe.getBoundingClientRect();
  const styles = window.getComputedStyle(grid);

  return {
    x: rect.width + (Number.parseFloat(styles.columnGap) || 0),
    y: rect.height + (Number.parseFloat(styles.rowGap) || 0),
  };
}

function offsetCell(
  widget: PlaygroundWidget,
  delta: { x: number; y: number },
  step: { x: number; y: number },
): PlaygroundCell {
  return {
    x: widget.x + Math.round(delta.x / Math.max(1, step.x)),
    y: widget.y + Math.round(delta.y / Math.max(1, step.y)),
  };
}

function arrowDelta(
  event: KeyboardEvent,
  step: { x: number; y: number },
): { x: number; y: number } | null {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return null;
  }

  switch (event.key) {
    case "ArrowLeft":
      return { x: -step.x, y: 0 };
    case "ArrowRight":
      return { x: step.x, y: 0 };
    case "ArrowDown":
      return { x: 0, y: step.y };
    case "ArrowUp":
      return { x: 0, y: -step.y };
    default:
      return null;
  }
}
