"use client";

import { Link, router } from "@inertiajs/react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  LogOut,
  MessageSquarePlus,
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
import SuggestionDialog from "@/features/home/components/SuggestionDialog";
import WallpaperPicker from "@/features/home/components/WallpaperPicker";
import { GRID_BREAKPOINT } from "@/features/home/helpers/gridLayout";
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
import { LEGAL_LINKS } from "@/shared/constants/legalLinks";
import { hexToHue } from "@/themes/themeColor";
import { deriveHueTint, getTint, THEMES, TINTS } from "@/themes/themeTokens";
import { resolveThemeTint } from "@/themes/tintPreference";
import { preloadThemeUis } from "@/themes/themeUi";

export const SETTINGS_PANEL_WIDTH = 360;

const FAB_GAP = 24;

export type SettingsPanelProps = {
  open: boolean;
  editing: boolean;
  onToggleEdit: () => void;
  onOpenSettings: () => void;
  onClosePanel: () => void;
  toggleDisabled: boolean;
};

export default function SettingsPanel({
  open,
  editing,
  onToggleEdit,
  onOpenSettings,
  onClosePanel,
  toggleDisabled,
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
  const isCompact = viewportWidth < GRID_BREAKPOINT;
  const showDeviceControl = !isCompact;
  const showToggle = !open || !isCompact;
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryMounted, setGalleryMounted] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const changeThemeRef = useRef<HTMLButtonElement>(null);
  const suggestionTriggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(open);
  const wasGalleryOpenRef = useRef(galleryOpen);
  const wasSuggestionOpenRef = useRef(suggestionOpen);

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
      setSuggestionOpen(false);
      clearPreview();
    }
  }, [clearPreview, open]);

  useEffect(() => () => clearPreview(), [clearPreview]);

  useEffect(() => {
    if (galleryOpen) {
      setGalleryMounted(true);
    }
  }, [galleryOpen]);

  useEffect(() => {
    if (open === wasOpenRef.current) {
      return;
    }

    wasOpenRef.current = open;

    if (open) {
      if (isCompact) {
        closeButtonRef.current?.focus();
      } else {
        titleRef.current?.focus();
      }

      return;
    }

    if (isCompact && editing) {
      settingsButtonRef.current?.focus();
      return;
    }

    fabRef.current?.focus();
  }, [editing, isCompact, open]);

  useEffect(() => {
    if (wasSuggestionOpenRef.current && !suggestionOpen) {
      suggestionTriggerRef.current?.focus();
    }

    wasSuggestionOpenRef.current = suggestionOpen;
  }, [suggestionOpen]);

  useEffect(() => {
    if (!open || !isCompact || suggestionOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      event.stopPropagation();
      onClosePanel();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isCompact, onClosePanel, open, suggestionOpen]);

  useEffect(() => {
    if (!open) {
      wasGalleryOpenRef.current = galleryOpen;
      return;
    }

    if (galleryOpen === wasGalleryOpenRef.current) {
      return;
    }

    wasGalleryOpenRef.current = galleryOpen;

    if (galleryOpen) {
      titleRef.current?.focus();
      return;
    }

    changeThemeRef.current?.focus();
  }, [galleryOpen, open]);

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
          className={
            "fixed z-50 " +
            (isCompact
              ? "bottom-[calc(env(safe-area-inset-bottom)+4rem)] right-6 flex flex-col items-end gap-2"
              : "bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]")
          }
          style={
            isCompact
              ? undefined
              : { right: open ? SETTINGS_PANEL_WIDTH + FAB_GAP : FAB_GAP }
          }
        >
          {isCompact ? (
            editing ? (
              <>
                <Button
                  className="h-12 gap-2 rounded-full px-5 shadow-lg"
                  disabled={toggleDisabled}
                  onClick={onOpenSettings}
                  ref={settingsButtonRef}
                  type="button"
                  variant="secondary"
                >
                  <Palette className="size-4" />
                  <span className="text-sm font-semibold">
                    {t("home.settings")}
                  </span>
                </Button>
                <Button
                  className="h-12 gap-2 rounded-full px-5 shadow-lg"
                  disabled={toggleDisabled}
                  onClick={onToggleEdit}
                  type="button"
                >
                  <Check className="size-4" />
                  <span className="text-sm font-semibold">
                    {t("home.exitEditMode")}
                  </span>
                </Button>
              </>
            ) : (
              <Button
                className="h-12 gap-2 rounded-full px-5 shadow-lg"
                disabled={toggleDisabled}
                onClick={onToggleEdit}
                type="button"
              >
                <Pencil className="size-4" />
                <span className="text-sm font-semibold">
                  {t("home.enterEditMode")}
                </span>
              </Button>
            )
          ) : (
            <Button
              aria-pressed={open}
              className="h-12 gap-2 rounded-full px-5 shadow-lg"
              disabled={toggleDisabled}
              onClick={onToggleEdit}
              ref={fabRef}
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
          )}
        </div>
      ) : null}

      {open ? (
        <aside
          aria-label={t("settings.title")}
          className={
            "settings-panel-aside fixed inset-y-0 right-0 z-40 flex max-w-full flex-col border-border bg-card text-card-foreground shadow-xl" +
            (isCompact
              ? " left-0 w-full border-l-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
              : " border-l")
          }
          id="settings-panel"
          style={{ width: isCompact ? "100%" : SETTINGS_PANEL_WIDTH }}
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

              <h1
                className="truncate text-base font-medium text-foreground outline-none"
                ref={titleRef}
                tabIndex={-1}
              >
                {t(
                  galleryOpen ? "settings.themeGalleryTitle" : "settings.title",
                )}
              </h1>
            </div>

            <Button
              aria-label={t("settings.close")}
              onClick={onClosePanel}
              ref={closeButtonRef}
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
                    ref={changeThemeRef}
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
                    <h2 className="text-sm font-semibold text-foreground">
                      {t("theme.tintLabel")}
                    </h2>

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

              <button
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
                onClick={() => setSuggestionOpen(true)}
                ref={suggestionTriggerRef}
                type="button"
              >
                <span className="flex items-center gap-2">
                  <MessageSquarePlus aria-hidden="true" className="size-4" />
                  {t("suggestions.trigger")}
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="text-muted-foreground"
                />
              </button>

              <Button
                className="w-full"
                onClick={() => router.post("/logout")}
                type="button"
                variant="outline"
              >
                <LogOut />
                {t("settings.signOut")}
              </Button>

              <nav
                aria-label={t("legal.links.label")}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1"
              >
                {LEGAL_LINKS.map((link) => (
                  <Link
                    className="inline-flex min-h-6 items-center rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
                    href={link.href}
                    key={link.href}
                  >
                    {t(link.labelKey)}
                  </Link>
                ))}
                <Link
                  className="inline-flex min-h-6 items-center rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
                  href="/faq"
                >
                  {t("support.links.help")}
                </Link>
                <Link
                  className="inline-flex min-h-6 items-center rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
                  href="/contact"
                >
                  {t("support.links.contact")}
                </Link>
              </nav>

              <SuggestionDialog
                onClose={() => setSuggestionOpen(false)}
                visible={suggestionOpen}
              />
            </footer>
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}
