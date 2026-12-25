"use client";

import { cn } from "cn";
import { useEffect, useRef, useState } from "react";

import { canEditPage } from "@/features/home/helpers/editAccess";
import {
  getInitialEditorMode,
  normalizeEditorMode,
  type EditorModeState,
} from "@/features/home/helpers/editorMode";
import { GRID_BREAKPOINT } from "@/features/home/helpers/gridLayout";
import { getHomeLayout } from "@/features/home/helpers/homeLayout";
import useCardGrid from "@/features/home/hooks/useCardGrid";
import useFittedFontSizes from "@/features/home/hooks/useFittedFontSizes";
import useGridAutoScroll from "@/features/home/hooks/useGridAutoScroll";
import useGridDrag from "@/features/home/hooks/useGridDrag";
import useGridView from "@/features/home/hooks/useGridView";
import useHomeEditor from "@/features/home/hooks/useHomeEditor";
import useHomeWidgets from "@/features/home/hooks/useHomeWidgets";
import useProfile from "@/features/home/hooks/useProfile";
import useAuth from "@/shared/hooks/useAuth";
import useDevicePreview from "@/shared/hooks/useDevicePreview";
import usePresence from "@/shared/hooks/usePresence";
import useReducedMotion from "@/shared/hooks/useReducedMotion";
import useTheme from "@/shared/hooks/useTheme";
import useViewportWidth from "@/shared/hooks/useViewportWidth";
import { usePageDocument } from "@/shared/page/PageDocumentProvider";

import DevicePreviewFrame, {
  DEVICE_FRAME_EXIT_MS,
  PHONE_SCREEN_WIDTH,
} from "./DevicePreviewFrame";
import HomeCanvas from "./HomeCanvas";
import HomeOverlays, { HomeSettingsPanel } from "./HomeOverlays";
import OnboardingTutorial from "./OnboardingTutorial";
import PremiumPreviewToast from "./PremiumPreviewToast";
import ProfileCard from "./ProfileCard";
import { SETTINGS_PANEL_WIDTH } from "./SettingsPanel";

const PROFILE_CARD_FADE_MS = 300;

export type HomeGridProps = {
  ownerId: number | null;
  onboarding?: boolean;
  onChromeInertChange?: (inert: boolean) => void;
};

export default function HomeGrid({
  ownerId,
  onboarding = false,
  onChromeInertChange,
}: HomeGridProps) {
  const viewportWidth = useViewportWidth();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { completeOnboarding } = usePageDocument();
  const reducedMotion = useReducedMotion();
  const canEdit = canEditPage(user, ownerId);
  const [onboardingActive, setOnboardingActive] = useState(onboarding);
  const [leavingProfile, setLeavingProfile] = useState(false);
  const showOnboarding = canEdit && onboarding && onboardingActive;
  const { mobilePreview, setMobilePreview } = useDevicePreview();
  const previewActive = mobilePreview && viewportWidth >= GRID_BREAKPOINT;
  const framePresent = usePresence(previewActive, DEVICE_FRAME_EXIT_MS);
  const windowWidth = framePresent ? PHONE_SCREEN_WIDTH : viewportWidth;
  const compactViewport = viewportWidth < GRID_BREAKPOINT;
  const [mode, setMode] = useState<EditorModeState | null>(null);
  const defaultMode = getInitialEditorMode({
    canEdit,
    compact: compactViewport,
    showOnboarding,
  });
  const editorMode =
    canEdit && !showOnboarding
      ? normalizeEditorMode(mode ?? defaultMode, compactViewport)
      : defaultMode;
  const isEditing = editorMode.isEditing;
  const isPanelOpen = editorMode.isPanelOpen;
  const panelCovered = compactViewport && isPanelOpen;
  const panelReservedWidth =
    isPanelOpen && !compactViewport ? SETTINGS_PANEL_WIDTH : 0;
  const homeLayout = getHomeLayout(windowWidth, panelReservedWidth);
  const { compact: isCompact, pageWidth, profileWidth } = homeLayout;
  const panelInset = isPanelOpen && !isCompact ? SETTINGS_PANEL_WIDTH : 0;
  const grid = useCardGrid(windowWidth, homeLayout.gridWidth);
  const widgets = useHomeWidgets();
  const profile = useProfile();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { layout, metrics } = grid;
  const gridOffsetY = isCompact ? metrics.padding + profileWidth : 0;
  const drag = useGridDrag({
    cards: grid.cards,
    metrics,
    layout,
    scrollRef,
    gridOffsetX: isCompact ? 0 : profileWidth,
    gridOffsetY,
    onCommitCards: grid.commitCards,
  });
  useGridAutoScroll({
    scrollRef,
    pointerRef: drag.pointerRef,
    enabled: drag.isDragging,
    onTick: drag.refreshTarget,
  });
  useEffect(() => drag.cancelDrag(), [drag.cancelDrag, metrics.columns]);
  const editor = useHomeEditor({
    isEditing,
    isPanelOpen,
    compact: compactViewport,
    setMode,
    grid,
    widgets,
    profile,
    scrollRef,
    gridOffsetY,
    setMobilePreview,
  });
  const view = useGridView({
    grid,
    widgets,
    drag,
    activeCardId: editor.activeCardId,
    canEdit,
    showOnboarding,
    isEditing,
  });
  useEffect(() => {
    if (!leavingProfile) {
      return;
    }

    const timer = setTimeout(() => {
      setLeavingProfile(false);
      setOnboardingActive(false);
    }, PROFILE_CARD_FADE_MS);

    return () => clearTimeout(timer);
  }, [leavingProfile]);

  const handleOnboardingDone = () => {
    if (reducedMotion) {
      setOnboardingActive(false);
      return;
    }

    setLeavingProfile(true);
  };
  const fitted = useFittedFontSizes();
  const profileCard = (
    <div className="relative w-full">
      {showOnboarding ? (
        <div
          className={cn(
            "relative w-full",
            leavingProfile && "profile-card-leaving",
          )}
        >
          <OnboardingTutorial
            compact={isCompact}
            leaving={leavingProfile}
            onDone={handleOnboardingDone}
            onSave={completeOnboarding}
          />
        </div>
      ) : null}
      {!showOnboarding || leavingProfile ? (
        <div
          className={cn(
            leavingProfile
              ? "profile-card-entering absolute inset-0"
              : "relative w-full",
          )}
        >
          <ProfileCard
            editing={isEditing || leavingProfile}
            onChange={profile.updateProfile}
            onPickAvatar={editor.handlePickAvatar}
            profile={profile.profile}
          />
        </div>
      ) : null}
    </div>
  );
  const gridContent = (
    <HomeCanvas
      accents={theme.accents}
      drag={drag}
      editor={editor}
      fitted={fitted}
      grid={grid}
      isCompact={isCompact}
      isEditing={isEditing}
      showOnboarding={showOnboarding}
      view={view}
      widgets={widgets}
    />
  );
  const shellClassName =
    "relative flex w-full flex-col overflow-hidden outline-none " +
    (framePresent
      ? "h-full"
      : "app-backdrop h-dvh pt-[env(safe-area-inset-top)]");
  useEffect(() => {
    onChromeInertChange?.(panelCovered || showOnboarding);
  }, [onChromeInertChange, panelCovered, showOnboarding]);
  const scrollPaddingClassName = !compactViewport
    ? "pb-[calc(env(safe-area-inset-bottom)+7.5rem)]"
    : isEditing
      ? "pb-[calc(env(safe-area-inset-bottom)+12rem)]"
      : "pb-[calc(env(safe-area-inset-bottom)+8.5rem)]";
  const appShell = (
    <main
      aria-hidden={panelCovered ? true : undefined}
      className={shellClassName}
      inert={panelCovered ? true : undefined}
      tabIndex={-1}
    >
      {showOnboarding ? (
        <div
          aria-hidden
          className={cn(
            "fixed inset-0 z-20 bg-background/70 backdrop-blur-[2px]",
            leavingProfile && "onboarding-backdrop-leaving",
          )}
        />
      ) : null}
      <div
        className={
          "relative flex min-h-0 flex-1 justify-center" +
          (showOnboarding ? "" : " z-10")
        }
        style={{ paddingRight: panelInset }}
      >
        <div
          className={
            "h-full overflow-y-auto overflow-x-hidden " +
            scrollPaddingClassName +
            (showOnboarding ? " pointer-events-none select-none" : "")
          }
          ref={scrollRef}
          style={{ width: isCompact ? metrics.contentWidth : pageWidth }}
        >
          {isCompact ? (
            <>
              <div
                className={
                  "relative mx-auto" +
                  (showOnboarding ? " z-30 pointer-events-auto" : " z-10")
                }
                style={{
                  width: profileWidth + metrics.padding * 2,
                  paddingTop: metrics.padding,
                  paddingLeft: metrics.padding,
                  paddingRight: metrics.padding,
                }}
              >
                {profileCard}
              </div>
              {gridContent}
            </>
          ) : (
            <div
              className="mx-auto flex items-start"
              style={{ width: pageWidth }}
            >
              <div
                className={
                  "sticky top-0 shrink-0 pt-4" +
                  (showOnboarding
                    ? " relative z-30 pointer-events-auto"
                    : " z-10")
                }
                style={{ width: profileWidth }}
              >
                {profileCard}
              </div>
              {gridContent}
            </div>
          )}
        </div>
      </div>
      <PremiumPreviewToast insetRight={previewActive ? 0 : panelInset} />
      <HomeOverlays editor={editor} isCompact={isCompact} widgets={widgets} />
    </main>
  );
  return (
    <>
      {framePresent ? (
        <DevicePreviewFrame
          active={previewActive}
          reservedWidth={panelReservedWidth}
        >
          {appShell}
        </DevicePreviewFrame>
      ) : (
        appShell
      )}
      {canEdit && !showOnboarding ? (
        <HomeSettingsPanel
          editing={isEditing}
          onClosePanel={editor.handleClosePanel}
          onOpenSettings={editor.handleOpenSettings}
          onToggleEdit={editor.handleToggleEdit}
          open={isPanelOpen}
          toggleDisabled={drag.isDragging || drag.isSettling}
        />
      ) : null}
    </>
  );
}
