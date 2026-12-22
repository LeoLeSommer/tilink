"use client";

import { useLayoutEffect, useRef, useState } from "react";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import FitMeasurer from "@/features/home/widgets/text/FitMeasurer";
import {
  EMPTY_WIDGET_FONT_SIZE,
  getWidgetTextStyle,
} from "@/features/home/widgets/text/textFit";
import type { TextWidgetData } from "@/features/home/widgets/text/types";
import useTheme from "@/shared/hooks/useTheme";

const FONT_SIZE_ANIMATION_MS = 140;

type Box = {
  width: number;
  height: number;
};

export type TextWidgetProps = WidgetBodyProps<TextWidgetData>;

export default function TextWidget({
  widget,
  editing,
  onChange,
  onFittedFontSize,
  onFocus,
  initialFontSize,
  accessibilityLabel,
  placeholder,
}: TextWidgetProps) {
  const { colors } = useTheme();
  const [box, setBox] = useState<Box>({ width: 0, height: 0 });
  const [fontSize, setFontSize] = useState<number | null>(
    initialFontSize ?? null,
  );
  const [growthPending, setGrowthPending] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const text = widget.text;

  useLayoutEffect(() => {
    const node = containerRef.current;

    if (!node) {
      return;
    }

    const measure = () => {
      const rect = node.getBoundingClientRect();

      setBox((current) =>
        current.width === rect.width && current.height === rect.height
          ? current
          : { width: rect.width, height: rect.height },
      );
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  const handleChangeText = (nextText: string) => {
    setGrowthPending(text === "" || nextText.length < text.length);

    if (nextText === "") {
      setFontSize(null);
    }

    onChange({ ...widget, text: nextText });
  };

  const handleSettled = (size: number) => {
    setGrowthPending(false);
    setFontSize((current) => (current === size ? current : size));
    onFittedFontSize?.(size);
  };

  const isEmpty = text === "";
  const textFontSize = isEmpty ? EMPTY_WIDGET_FONT_SIZE : fontSize;
  const currentFitSize = textFontSize ?? EMPTY_WIDGET_FONT_SIZE;
  const fitKey = editing
    ? `${box.width}x${box.height}:${text}:${currentFitSize}`
    : `${box.width}x${box.height}:${text}`;
  const textTransition = `font-size ${FONT_SIZE_ANIMATION_MS}ms ease-out, line-height ${FONT_SIZE_ANIMATION_MS}ms ease-out`;

  return (
    <div
      className="relative flex h-full w-full overflow-hidden"
      ref={containerRef}
    >
      {!isEmpty && box.width > 0 && box.height > 0 ? (
        <FitMeasurer
          key={fitKey}
          allowGrowth={growthPending}
          currentFontSize={currentFitSize}
          editing={editing}
          height={box.height}
          onSettled={handleSettled}
          text={text}
          width={box.width}
        />
      ) : null}

      {editing ? (
        <textarea
          aria-label={accessibilityLabel}
          className="h-full w-full resize-none overflow-hidden rounded-sm bg-transparent p-0 placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
          onChange={(event) => handleChangeText(event.target.value)}
          onFocus={onFocus}
          placeholder={placeholder}
          style={{
            ...getWidgetTextStyle(currentFitSize, colors.foreground),
            transition: textTransition,
          }}
          value={text}
        />
      ) : isEmpty ? (
        <p
          className="text-muted-foreground"
          style={getWidgetTextStyle(
            EMPTY_WIDGET_FONT_SIZE,
            colors.mutedForeground,
          )}
        >
          {placeholder}
        </p>
      ) : textFontSize !== null ? (
        <p
          className="whitespace-pre-wrap break-words"
          style={{
            ...getWidgetTextStyle(textFontSize, colors.foreground),
            transition: textTransition,
          }}
        >
          {text}
        </p>
      ) : null}
    </div>
  );
}
