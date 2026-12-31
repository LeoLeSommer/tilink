"use client";

import { useEffect, useRef, useState } from "react";

import AddWidgetMenu from "@/features/home/components/AddWidgetMenu";
import ProfileAvatarEditor from "@/features/home/components/ProfileAvatarEditor";
import SettingsPanel, {
  type SettingsPanelProps,
} from "@/features/home/components/SettingsPanel";
import SuggestionDialog from "@/features/home/components/SuggestionDialog";
import type { HomeEditor } from "@/features/home/hooks/useHomeEditor";
import DeleteWidgetDialog from "@/features/home/widgets/DeleteWidgetDialog";
import type { HomeWidget } from "@/features/home/widgets/types";

export type HomeOverlaysProps = {
  editor: Pick<
    HomeEditor,
    | "isAddMenuOpen"
    | "handleCloseAddMenu"
    | "handleSelectWidget"
    | "deleteCardId"
    | "handleCancelDelete"
    | "handleConfirmDelete"
    | "overlayCard"
    | "overlayWidget"
    | "Overlay"
    | "handleCloseOverlay"
    | "avatarEditor"
    | "handleApplyAvatar"
    | "handleCancelAvatar"
  >;
  isCompact: boolean;
  widgets: {
    updateWidget: (cardId: string, widget: HomeWidget) => void;
  };
};

export default function HomeOverlays({
  editor,
  isCompact,
  widgets,
}: HomeOverlaysProps) {
  const {
    Overlay,
    avatarEditor,
    deleteCardId,
    handleApplyAvatar,
    handleCancelAvatar,
    handleCancelDelete,
    handleCloseAddMenu,
    handleCloseOverlay,
    handleConfirmDelete,
    handleSelectWidget,
    isAddMenuOpen,
    overlayCard,
    overlayWidget,
  } = editor;
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const wasSuggestionOpenRef = useRef(suggestionOpen);

  useEffect(() => {
    if (wasSuggestionOpenRef.current && !suggestionOpen) {
      window.requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>("[data-add-widget-trigger]")
          ?.focus();
      });
    }

    wasSuggestionOpenRef.current = suggestionOpen;
  }, [suggestionOpen]);

  return (
    <>
      <AddWidgetMenu
        onClose={handleCloseAddMenu}
        onSelect={handleSelectWidget}
        onSuggest={() => setSuggestionOpen(true)}
        visible={isCompact && isAddMenuOpen}
      />

      <SuggestionDialog
        onClose={() => setSuggestionOpen(false)}
        visible={suggestionOpen}
      />

      <DeleteWidgetDialog
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        visible={deleteCardId !== null}
      />

      {Overlay && overlayCard && overlayWidget ? (
        <Overlay
          key={overlayCard.id}
          onChange={(next) => widgets.updateWidget(overlayCard.id, next)}
          onClose={handleCloseOverlay}
          widget={overlayWidget}
        />
      ) : null}

      {avatarEditor ? (
        <ProfileAvatarEditor
          key="profile-avatar"
          onApply={handleApplyAvatar}
          onCancel={handleCancelAvatar}
          uri={avatarEditor.uri}
        />
      ) : null}
    </>
  );
}

export function HomeSettingsPanel(props: SettingsPanelProps) {
  return <SettingsPanel {...props} />;
}
