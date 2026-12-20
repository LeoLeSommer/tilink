"use client";

import AddWidgetMenu from "@/features/home/components/AddWidgetMenu";
import ProfileAvatarEditor from "@/features/home/components/ProfileAvatarEditor";
import SettingsPanel, {
  type SettingsPanelProps,
} from "@/features/home/components/SettingsPanel";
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
    | "overlaySelection"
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
    overlaySelection,
  } = editor;

  return (
    <>
      <AddWidgetMenu
        onClose={handleCloseAddMenu}
        onSelect={handleSelectWidget}
        visible={isCompact && isAddMenuOpen}
      />

      <DeleteWidgetDialog
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        visible={deleteCardId !== null}
      />

      {Overlay && overlayCard && overlayWidget ? (
        <Overlay
          initialSelection={overlaySelection ?? undefined}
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

export function HomeSettingsPanel({
  open,
  onOpenChange,
  toggleDisabled,
}: SettingsPanelProps) {
  return (
    <SettingsPanel
      onOpenChange={onOpenChange}
      open={open}
      toggleDisabled={toggleDisabled}
    />
  );
}
