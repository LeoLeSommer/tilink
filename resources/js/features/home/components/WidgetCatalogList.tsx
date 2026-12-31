"use client";

import {
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageSquarePlus,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  WIDGET_CATALOG,
  WIDGET_GROUPS,
  type WidgetGroup,
} from "@/features/home/widgets/definitions";
import type { WidgetType } from "@/features/home/widgets/types";
import usePremium from "@/shared/hooks/usePremium";
import PremiumFeatureBanner from "./PremiumFeatureBanner";

export type WidgetCatalogListProps = {
  disabled?: boolean;
  initialGroupId?: string;
  onSelect: (type: WidgetType) => void;
  onSuggest?: () => void;
};

const ITEM_CLASSNAME =
  "flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-accent active:bg-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:active:bg-transparent";

const SUGGEST_CLASSNAME =
  "mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none";

const LOCKED_SELECTED_CLASSNAME =
  "relative z-10 bg-accent ring-1 ring-primary/40";

type CatalogDefinition = (typeof WIDGET_CATALOG)[number];

const ENTER_ANIMATION = {
  back: "animate-in fade-in slide-in-from-left duration-200 ease-out",
  forward: "animate-in fade-in slide-in-from-right duration-200 ease-out",
} as const;

export function WidgetCatalogButton({
  definition,
  disabled,
  locked,
  onLockedPress,
  onSelect,
  selected,
}: {
  definition: CatalogDefinition;
  disabled?: boolean;
  locked?: boolean;
  onLockedPress?: (type: WidgetType) => void;
  onSelect: (type: WidgetType) => void;
  selected?: boolean;
}) {
  const { t } = useTranslation();

  const content = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-surface-foreground">
        <definition.Icon aria-hidden size={20} strokeWidth={1.8} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold text-foreground">
          {t(definition.add.labelKey)}
        </span>
        <span className="text-xs text-muted-foreground">
          {t(definition.add.hintKey)}
        </span>
      </span>

      {locked ? (
        <span className="flex shrink-0 items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          <Lock aria-hidden className="size-3" />
          {t("home.widgets.common.premiumLabel")}
        </span>
      ) : null}
    </>
  );

  if (locked) {
    return (
      <button
        aria-pressed={selected}
        className={`${ITEM_CLASSNAME}${selected ? ` ${LOCKED_SELECTED_CLASSNAME}` : ""}`}
        data-active={selected ? "true" : undefined}
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            onLockedPress?.(definition.type);
          }
        }}
        type="button"
      >
        {content}
      </button>
    );
  }

  return (
    <button
      className={ITEM_CLASSNAME}
      disabled={disabled}
      onClick={() => onSelect(definition.type)}
      type="button"
    >
      {content}
    </button>
  );
}

export default function WidgetCatalogList({
  disabled,
  initialGroupId,
  onSelect,
  onSuggest,
}: WidgetCatalogListProps) {
  const { t } = useTranslation();
  const premium = usePremium();
  const [activeGroupId, setActiveGroupId] = useState<string | null>(
    initialGroupId ?? null,
  );
  const [direction, setDirection] = useState<"forward" | "back" | null>(null);
  const [selectedLockedType, setSelectedLockedType] =
    useState<WidgetType | null>(null);

  const inlineGroups = WIDGET_GROUPS.filter((group) => group.expanded);
  const categoryGroups = WIDGET_GROUPS.filter((group) => !group.expanded);
  const activeGroup = WIDGET_GROUPS.find((group) => group.id === activeGroupId);
  const bannerActive = !disabled && !premium && selectedLockedType !== null;

  function openGroup(groupId: string) {
    setDirection("forward");
    setActiveGroupId(groupId);
    setSelectedLockedType(null);
  }

  function closeGroup() {
    setDirection("back");
    setActiveGroupId(null);
    setSelectedLockedType(null);
  }

  function renderGroupWidgets(group: WidgetGroup) {
    return group.types.map((type) => {
      const definition = WIDGET_CATALOG.find((entry) => entry.type === type);
      const locked = !premium && type === "video";

      return definition ? (
        <WidgetCatalogButton
          key={type}
          definition={definition}
          disabled={disabled}
          locked={locked}
          onLockedPress={setSelectedLockedType}
          onSelect={onSelect}
          selected={locked && selectedLockedType === type}
        />
      ) : null;
    });
  }

  const suggestPrompt =
    onSuggest && !disabled ? (
      <button className={SUGGEST_CLASSNAME} onClick={onSuggest} type="button">
        <MessageSquarePlus aria-hidden="true" className="size-4" />
        {t("suggestions.widgetPrompt")}
      </button>
    ) : null;

  if (activeGroup) {
    return (
      <div
        key={activeGroup.id}
        className={`flex flex-col ${direction ? ENTER_ANIMATION[direction] : ""}`}
      >
        <div className="flex items-center gap-1 pb-1 pl-1 pr-3">
          <button
            aria-label={t("home.widgets.common.addWidgetBack")}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-accent hover:text-foreground"
            onClick={closeGroup}
            type="button"
          >
            <ChevronLeft aria-hidden size={18} />
          </button>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t(activeGroup.labelKey)}
          </h3>
        </div>

        <div className="flex flex-col">{renderGroupWidgets(activeGroup)}</div>

        <PremiumFeatureBanner active={bannerActive} />

        {suggestPrompt}
      </div>
    );
  }

  return (
    <div
      key="root"
      className={`flex flex-col gap-1 ${direction ? ENTER_ANIMATION[direction] : ""}`}
    >
      {inlineGroups.map((group) => (
        <div key={group.id} className="flex flex-col">
          {renderGroupWidgets(group)}
        </div>
      ))}

      <div className="flex flex-col">
        {categoryGroups.map((group) => (
          <button
            key={group.id}
            className={`${ITEM_CLASSNAME} justify-between`}
            disabled={disabled}
            onClick={() => openGroup(group.id)}
            type="button"
          >
            <span className="text-sm font-semibold text-foreground">
              {t(group.labelKey)}
            </span>
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
          </button>
        ))}
      </div>

      <PremiumFeatureBanner active={bannerActive} />

      {suggestPrompt}
    </div>
  );
}
