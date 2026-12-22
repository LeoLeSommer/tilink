"use client";

import { Link, router } from "@inertiajs/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronRight,
  Copy,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Pencil,
  Smartphone,
  Star,
  Sun,
  X,
} from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import PremiumPreviewBanner from "@/features/home/components/PremiumPreviewBanner";
import StatsPanel from "@/features/home/components/StatsPanel";
import WallpaperPicker from "@/features/home/components/WallpaperPicker";
import {
  GRID_BREAKPOINT,
  type GridCard,
  sortCardsByReadingOrder,
} from "@/features/home/helpers/gridLayout";
import { getWidgetDefinition } from "@/features/home/widgets/definitions";
import { getWidget } from "@/features/home/widgets/homeWidget";
import type { WidgetMap } from "@/features/home/widgets/types";
import ButtonGroup from "@/shared/components/ButtonGroup";
import ThemePickerCard from "@/shared/components/theme/ThemePickerCard";
import TintSwatch from "@/shared/components/theme/TintSwatch";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";
import useDevicePreview from "@/shared/hooks/useDevicePreview";
import useAuth from "@/shared/hooks/useAuth";
import usePageUrl from "@/shared/hooks/usePageUrl";
import usePremium from "@/shared/hooks/usePremium";
import useTheme from "@/shared/hooks/useTheme";
import useViewportWidth from "@/shared/hooks/useViewportWidth";
import { hexToHue } from "@/themes/themeColor";
import { deriveHueTint, getTint, THEMES, TINTS } from "@/themes/themeTokens";
import { resolveThemeTint } from "@/themes/tintPreference";
import { preloadThemeUis } from "@/themes/themeUi";

export const SETTINGS_PANEL_WIDTH = 360;

const FAB_GAP = 24;
const FAB_PANEL_CLEARANCE = 200;

export type SettingsPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toggleDisabled: boolean;
  cards?: GridCard[];
  widgets?: WidgetMap;
  onMoveCard?: (cardId: string, direction: -1 | 1) => number | null;
};

export default function SettingsPanel({
  open,
  onOpenChange,
  toggleDisabled,
  cards = [],
  widgets = {},
  onMoveCard,
}: SettingsPanelProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const pageUrl = usePageUrl();
  const premium = usePremium();
  const {
    theme,
    themeId,
    tint,
    tintHue,
    preferredMode,
    mode,
    previewThemeId,
    isPreviewing,
    setThemeId,
    setMode,
    setTint,
    setTintHue,
    previewTheme,
    clearPreview,
  } = useTheme();
  const activeTint = resolveThemeTint(theme, tint, tintHue);
  const activeTintId = activeTint.tintId;
  const hue = activeTint.hue;
  const sliderHue =
    hue ?? (activeTintId ? hexToHue(getTint(activeTintId).light) : 0);
  const viewportWidth = useViewportWidth();
  const { mobilePreview, setMobilePreview } = useDevicePreview();
  const showDeviceControl = viewportWidth >= GRID_BREAKPOINT;
  const showToggle =
    !open || viewportWidth >= SETTINGS_PANEL_WIDTH + FAB_PANEL_CLEARANCE;
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryMounted, setGalleryMounted] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [moveAnnouncement, setMoveAnnouncement] = useState("");
  const copyTimer = useRef<number | null>(null);
  const orderedCards = sortCardsByReadingOrder(cards);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (open) {
      preloadThemeUis();
    } else {
      setGalleryOpen(false);
      clearPreview();
    }
  }, [clearPreview, open]);

  useEffect(() => () => clearPreview(), [clearPreview]);

  useEffect(() => {
    if (open && viewportWidth < SETTINGS_PANEL_WIDTH + FAB_PANEL_CLEARANCE) {
      const root = document.documentElement;

      root.setAttribute("data-settings-panel-open", "true");

      return () => {
        root.removeAttribute("data-settings-panel-open");
      };
    }

    return undefined;
  }, [open, viewportWidth]);

  useEffect(() => {
    if (galleryOpen) {
      setGalleryMounted(true);
    }
  }, [galleryOpen]);

  const copyPageLink = () => {
    if (copyTimer.current !== null) {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
    setLinkCopied(false);

    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    navigator.clipboard.writeText(pageUrl).then(
      () => {
        setLinkCopied(true);
        copyTimer.current = window.setTimeout(() => {
          setLinkCopied(false);
          copyTimer.current = null;
        }, 2000);
      },
      () => {
        setLinkCopied(false);
      },
    );
  };

  return (
    <div className="settings-panel chrome-neutral">
      {showToggle ? (
        <div
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+1.5rem)] z-50"
          style={{ right: open ? SETTINGS_PANEL_WIDTH + FAB_GAP : FAB_GAP }}
        >
          <Button
            aria-controls="settings-panel"
            aria-expanded={open}
            className="h-12 gap-2 rounded-full px-5 shadow-lg"
            disabled={toggleDisabled}
            onClick={() => onOpenChange(!open)}
            type="button"
          >
            {open ? (
              <Check className="size-4" />
            ) : (
              <Pencil className="size-4" />
            )}
            <span className="text-sm font-semibold">
              {t(open ? "home.exitEditMode" : "home.enterEditMode")}
            </span>
          </Button>
        </div>
      ) : null}

      {open ? (
        <aside
          aria-labelledby="settings-panel-title"
          className="settings-panel-aside fixed inset-y-0 right-0 z-50 flex max-w-full flex-col border-l border-border bg-card text-card-foreground shadow-xl"
          id="settings-panel"
          onKeyDown={(event) => {
            if (event.key !== "Escape") {
              return;
            }

            event.stopPropagation();

            if (galleryOpen) {
              setGalleryOpen(false);
              return;
            }

            onOpenChange(false);
          }}
          style={{ width: SETTINGS_PANEL_WIDTH }}
        >
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
            <div className="flex min-w-0 items-center gap-2">
              {galleryOpen ? (
                <Button
                  aria-label={t("settings.backToSettings")}
                  onClick={() => setGalleryOpen(false)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <ArrowLeft />
                </Button>
              ) : null}

              <h2
                className="truncate text-base font-medium text-foreground"
                id="settings-panel-title"
              >
                {t(
                  galleryOpen ? "settings.themeGalleryTitle" : "settings.title",
                )}
              </h2>
            </div>

            <Button
              aria-label={t("settings.close")}
              onClick={() => onOpenChange(false)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X />
            </Button>
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden">
            <div
              className={`flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none ${
                galleryOpen ? "-translate-x-full" : "translate-x-0"
              }`}
            >
              <div
                aria-hidden={galleryOpen}
                className="flex h-full w-full shrink-0 flex-col gap-6 overflow-y-auto px-5 pb-8"
                inert={galleryOpen}
              >
                {showDeviceControl ? (
                  <>
                    <section className="flex flex-col gap-3">
                      <h2 className="text-sm font-semibold text-foreground">
                        {t("settings.device")}
                      </h2>

                      <ButtonGroup
                        ariaLabel={t("settings.device")}
                        onChange={(next) => setMobilePreview(next === "mobile")}
                        options={[
                          {
                            value: "desktop",
                            label: t("settings.deviceDesktop"),
                            icon: <Monitor />,
                          },
                          {
                            value: "mobile",
                            label: t("settings.deviceMobile"),
                            icon: <Smartphone />,
                          },
                        ]}
                        value={mobilePreview ? "mobile" : "desktop"}
                      />

                      <p className="text-xs leading-4 text-muted-foreground">
                        {t("settings.deviceHint")}
                      </p>
                    </section>

                    <Separator />
                  </>
                ) : null}

                {onMoveCard && orderedCards.length > 0 ? (
                  <>
                    <section className="flex flex-col gap-3">
                      <h2 className="text-sm font-semibold text-foreground">
                        {t("home.widgets.common.orderTitle")}
                      </h2>
                      <ol className="flex flex-col gap-2">
                        {orderedCards.map((card, index) => {
                          const widget = getWidget(widgets, card.id);
                          const definition = getWidgetDefinition(widget);
                          const name = t(definition.add.labelKey);
                          const number = card.id.replace("card-", "");

                          return (
                            <li
                              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-1.5 text-sm text-foreground"
                              key={card.id}
                            >
                              <span className="min-w-0 truncate">
                                {t("home.widgets.common.widgetOrderItem", {
                                  name,
                                  number,
                                })}
                              </span>
                              <span className="flex shrink-0 items-center gap-1">
                                <Button
                                  aria-label={`${t("home.widgets.common.moveEarlier")}: ${name}`}
                                  disabled={index === 0}
                                  onClick={() => {
                                    const position = onMoveCard(card.id, -1);

                                    if (position === null) {
                                      return;
                                    }

                                    setMoveAnnouncement(
                                      t("home.widgets.common.movedTo", {
                                        name,
                                        position,
                                      }),
                                    );
                                  }}
                                  size="icon-sm"
                                  type="button"
                                  variant="ghost"
                                >
                                  <ArrowUp />
                                </Button>
                                <Button
                                  aria-label={`${t("home.widgets.common.moveLater")}: ${name}`}
                                  disabled={index === orderedCards.length - 1}
                                  onClick={() => {
                                    const position = onMoveCard(card.id, 1);

                                    if (position === null) {
                                      return;
                                    }

                                    setMoveAnnouncement(
                                      t("home.widgets.common.movedTo", {
                                        name,
                                        position,
                                      }),
                                    );
                                  }}
                                  size="icon-sm"
                                  type="button"
                                  variant="ghost"
                                >
                                  <ArrowDown />
                                </Button>
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                      <span aria-live="polite" className="sr-only">
                        {moveAnnouncement}
                      </span>
                    </section>

                    <Separator />
                  </>
                ) : null}

                <section className="flex flex-col gap-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    {t("theme.title")}
                  </h2>

                  <PremiumPreviewBanner active={isPreviewing} />

                  <ThemePickerCard
                    hue={hue}
                    mode={preferredMode}
                    onPress={() => setGalleryOpen(true)}
                    selected
                    theme={theme}
                    tintId={activeTintId}
                  />

                  <Button
                    aria-label={t("settings.changeTheme")}
                    className="w-full"
                    onClick={() => setGalleryOpen(true)}
                    type="button"
                    variant="outline"
                  >
                    <Palette />
                    {t("settings.changeTheme")}
                  </Button>
                </section>

                {theme.mode === null ? (
                  <section className="flex flex-col gap-3">
                    <h2 className="text-sm font-semibold text-foreground">
                      {t("theme.modeLabel")}
                    </h2>

                    <ButtonGroup
                      ariaLabel={t("theme.modeLabel")}
                      onChange={setMode}
                      options={[
                        {
                          value: "light",
                          label: t("theme.modeLight"),
                          icon: <Sun />,
                        },
                        {
                          value: "dark",
                          label: t("theme.modeDark"),
                          icon: <Moon />,
                        },
                      ]}
                      value={preferredMode}
                    />
                  </section>
                ) : null}

                {theme.tint ? (
                  <section className="flex flex-col gap-3">
                    <p className="text-sm font-semibold text-foreground">
                      {t("theme.tintLabel")}
                    </p>

                    <div className="flex flex-wrap justify-between gap-y-3">
                      {TINTS.map((tint) => (
                        <TintSwatch
                          key={tint.id}
                          onPress={() => setTint(tint.id)}
                          selected={
                            hue === undefined && tint.id === activeTintId
                          }
                          tintId={tint.id}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        aria-label={t("theme.tintHueLabel")}
                        aria-valuetext={t("theme.tintHueValue", {
                          value: sliderHue,
                        })}
                        className="hue-slider min-w-0 flex-1"
                        max={359}
                        min={0}
                        onChange={(event) =>
                          setTintHue(Number(event.target.value))
                        }
                        step={1}
                        style={
                          {
                            "--hue-color": deriveHueTint(sliderHue, mode),
                          } as CSSProperties
                        }
                        type="range"
                        value={sliderHue}
                      />
                      <span className="w-10 shrink-0 text-right text-xs font-medium tabular-nums text-muted-foreground">
                        {t("theme.tintHueValue", { value: sliderHue })}
                      </span>
                    </div>
                  </section>
                ) : null}

                {theme.wallpaper ? <WallpaperPicker /> : null}

                <StatsPanel />
              </div>

              {galleryMounted ? (
                <div
                  aria-hidden={!galleryOpen}
                  className={`flex h-full w-full shrink-0 flex-col overflow-y-auto px-5 pb-8 ${
                    galleryOpen ? "" : "pointer-events-none"
                  }`}
                  inert={!galleryOpen}
                >
                  <div className="grid grid-cols-2 gap-3">
                    {THEMES.map((entry) => {
                      const preview = resolveThemeTint(entry, tint, tintHue);
                      const locked = !premium && entry.premium;

                      return (
                        <ThemePickerCard
                          hue={preview.hue}
                          key={entry.id}
                          locked={locked}
                          mode={preferredMode}
                          onPress={() => {
                            if (locked) {
                              if (previewThemeId !== entry.id) {
                                previewTheme(entry.id);
                              }

                              return;
                            }

                            setThemeId(entry.id);
                            setGalleryOpen(false);
                          }}
                          selected={entry.id === themeId}
                          theme={entry}
                          tintId={preview.tintId}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {user ? (
            <footer className="flex shrink-0 flex-col gap-3 border-t border-border px-5 py-4">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Tilink
                  </p>
                  <p
                    className="truncate text-sm text-foreground"
                    title={pageUrl}
                  >
                    {pageUrl}
                  </p>
                </div>

                <Button
                  aria-label={t("settings.copyPageLink")}
                  onClick={copyPageLink}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  {linkCopied ? <Check /> : <Copy />}
                </Button>

                <span aria-live="polite" className="sr-only">
                  {linkCopied ? t("settings.pageLinkCopied") : ""}
                </span>
              </div>

              <p className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>

              <Link
                className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                href="/premium"
              >
                <span className="flex items-center gap-2">
                  <Star aria-hidden="true" />
                  {t("settings.premium")}
                </span>
                {premium ? (
                  <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Check aria-hidden="true" className="size-3.5" />
                    {t("settings.premiumActive")}
                  </span>
                ) : (
                  <ChevronRight
                    aria-hidden="true"
                    className="text-muted-foreground"
                  />
                )}
              </Link>

              <Button
                className="w-full"
                onClick={() => router.post("/logout")}
                type="button"
                variant="outline"
              >
                <LogOut />
                {t("settings.signOut")}
              </Button>
            </footer>
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}
