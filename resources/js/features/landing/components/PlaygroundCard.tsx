"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Maximize2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  getPlaygroundSpan,
  type PlaygroundWidget,
} from "../helpers/playground";
import PlaygroundGlyph from "./PlaygroundGlyph";
import PlaygroundMock from "./PlaygroundMock";

export default function PlaygroundCard({
  label,
  onRemove,
  onResize,
  sizeLabel,
  widget,
}: {
  label: string;
  onRemove: (id: string) => void;
  onResize: (id: string) => void;
  sizeLabel: string;
  widget: PlaygroundWidget;
}) {
  const { t } = useTranslation();
  const { attributes, isDragging, listeners, setNodeRef, transform } =
    useDraggable({ id: widget.id });
  const span = getPlaygroundSpan(widget.size);

  return (
    <div
      className="landing-pg-slot"
      style={{
        gridColumn: `${widget.x + 1} / span ${span.width}`,
        gridRow: `${widget.y + 1} / span ${span.height}`,
      }}
    >
      <article
        className={`landing-pg-card landing-pg-card-${widget.type}${
          isDragging ? " landing-pg-card-dragging" : ""
        }`}
        data-landing-playground-widget={widget.type}
        data-widget-id={widget.id}
        ref={setNodeRef}
        style={
          transform
            ? { transform: CSS.Translate.toString(transform) }
            : undefined
        }
      >
        <header className="landing-pg-card-head">
          <PlaygroundGlyph type={widget.type} />
          <h3 className="landing-pg-name">{label}</h3>
          <button
            {...attributes}
            {...listeners}
            aria-label={t("landing.playground.moveWidget", { name: label })}
            className="landing-pg-grab"
            type="button"
          >
            <GripVertical aria-hidden="true" />
          </button>
        </header>
        <div className="landing-pg-body">
          <PlaygroundMock type={widget.type} />
        </div>
        <div className="landing-pg-actions">
          <span aria-hidden="true" className="landing-pg-size">
            {sizeLabel}
          </span>
          <button
            aria-label={t("landing.playground.resizeWidget", { name: label })}
            className="landing-pg-ctl"
            onClick={() => onResize(widget.id)}
            title={t("landing.playground.resize")}
            type="button"
          >
            <Maximize2 aria-hidden="true" />
          </button>
          <button
            aria-label={t("landing.playground.removeWidget", { name: label })}
            className="landing-pg-ctl landing-pg-ctl-remove"
            onClick={() => onRemove(widget.id)}
            title={t("landing.playground.remove")}
            type="button"
          >
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      </article>
    </div>
  );
}
