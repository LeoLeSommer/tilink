import type { useTranslation } from "react-i18next";

import { getLinkLabel } from "@/features/home/widgets/link/link";
import type { HomeWidget } from "@/features/home/widgets/types";

type Translate = ReturnType<typeof useTranslation>["t"];

const TEXT_SNIPPET_LENGTH = 40;

function widgetName(type: HomeWidget["type"], t: Translate): string {
  return t(`home.widgets.${type}.addLabel`);
}

export function getWidgetCardLabel(widget: HomeWidget, t: Translate): string {
  const type = widgetName(widget.type, t);

  if (widget.type === "text") {
    const snippet = Array.from(widget.text.replace(/\s+/g, " ").trim()).slice(
      0,
      TEXT_SNIPPET_LENGTH,
    );

    return snippet.length === 0
      ? t("home.widgets.common.widgetLabel", { type })
      : t("home.widgets.common.widgetLabelNamed", {
          type,
          name: snippet.join(""),
        });
  }

  if (widget.type === "link") {
    const name = getLinkLabel(widget).trim();

    return name === ""
      ? t("home.widgets.common.widgetLabel", { type })
      : t("home.widgets.common.widgetLabelNamed", { type, name });
  }

  return t("home.widgets.common.widgetLabel", { type });
}
