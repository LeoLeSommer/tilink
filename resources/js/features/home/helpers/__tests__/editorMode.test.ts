import { describe, expect, it } from "vitest";

import {
  closeSettingsPanel,
  enterEditMode,
  exitEditMode,
  getInitialEditorMode,
  normalizeEditorMode,
  openSettingsPanel,
  toggleEditing,
  VIEW_EDITOR_MODE,
} from "@/features/home/helpers/editorMode";

describe("editor mode", () => {
  it("opens the editor and the panel by default on desktop for the owner", () => {
    expect(
      getInitialEditorMode({
        canEdit: true,
        compact: false,
        showOnboarding: false,
      }),
    ).toEqual({ isEditing: true, isPanelOpen: true });
  });

  it("starts compact owners in view mode with the panel closed", () => {
    expect(
      getInitialEditorMode({
        canEdit: true,
        compact: true,
        showOnboarding: false,
      }),
    ).toEqual(VIEW_EDITOR_MODE);
  });

  it("forces view mode while onboarding or without edit rights", () => {
    const cases = [
      { canEdit: true, compact: false, showOnboarding: true },
      { canEdit: true, compact: true, showOnboarding: true },
      { canEdit: false, compact: false, showOnboarding: false },
      { canEdit: false, compact: true, showOnboarding: false },
    ];

    for (const options of cases) {
      expect(getInitialEditorMode(options)).toEqual(VIEW_EDITOR_MODE);
    }
  });

  it("enters edit mode without opening the panel on compact", () => {
    expect(enterEditMode(true)).toEqual({
      isEditing: true,
      isPanelOpen: false,
    });
    expect(enterEditMode(false)).toEqual({
      isEditing: true,
      isPanelOpen: true,
    });
  });

  it("exits edit mode and closes the panel on both layouts", () => {
    expect(exitEditMode()).toEqual(VIEW_EDITOR_MODE);
  });

  it("toggles edit mode from the canvas without touching the compact panel", () => {
    const view = VIEW_EDITOR_MODE;
    const editing = enterEditMode(true);

    expect(toggleEditing(view, true)).toEqual(editing);
    expect(toggleEditing(editing, true)).toEqual(VIEW_EDITOR_MODE);
  });

  it("keeps the desktop toggle coupled to the settings panel", () => {
    expect(toggleEditing(VIEW_EDITOR_MODE, false)).toEqual({
      isEditing: true,
      isPanelOpen: true,
    });
    expect(
      toggleEditing({ isEditing: true, isPanelOpen: true }, false),
    ).toEqual(VIEW_EDITOR_MODE);
  });

  it("opens settings on top of compact edit mode without exiting it", () => {
    expect(openSettingsPanel(enterEditMode(true))).toEqual({
      isEditing: true,
      isPanelOpen: true,
    });
  });

  it("keeps desktop edit mode and panel visibility coupled across resizes", () => {
    expect(normalizeEditorMode(enterEditMode(true), false)).toEqual({
      isEditing: true,
      isPanelOpen: true,
    });
    expect(
      normalizeEditorMode({ isEditing: false, isPanelOpen: true }, false),
    ).toEqual({ isEditing: true, isPanelOpen: true });
    expect(normalizeEditorMode(enterEditMode(true), true)).toEqual({
      isEditing: true,
      isPanelOpen: false,
    });
  });

  it("closing the panel keeps compact edit mode but exits desktop edit mode", () => {
    const compactEditing = openSettingsPanel(enterEditMode(true));

    expect(closeSettingsPanel(compactEditing, true)).toEqual({
      isEditing: true,
      isPanelOpen: false,
    });
    expect(closeSettingsPanel(compactEditing, false)).toEqual(VIEW_EDITOR_MODE);
  });
});
