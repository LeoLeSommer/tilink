export type EditorModeState = {
  isEditing: boolean;
  isPanelOpen: boolean;
};

export const VIEW_EDITOR_MODE: EditorModeState = {
  isEditing: false,
  isPanelOpen: false,
};

export function getInitialEditorMode({
  canEdit,
  compact,
  showOnboarding,
}: {
  canEdit: boolean;
  compact: boolean;
  showOnboarding: boolean;
}): EditorModeState {
  if (!canEdit || showOnboarding || compact) {
    return VIEW_EDITOR_MODE;
  }

  return { isEditing: true, isPanelOpen: true };
}

export function normalizeEditorMode(
  state: EditorModeState,
  compact: boolean,
): EditorModeState {
  if (compact || state.isEditing === state.isPanelOpen) {
    return state;
  }

  return state.isEditing
    ? { ...state, isPanelOpen: true }
    : { ...state, isEditing: true };
}

export function enterEditMode(compact: boolean): EditorModeState {
  return { isEditing: true, isPanelOpen: !compact };
}

export function exitEditMode(): EditorModeState {
  return VIEW_EDITOR_MODE;
}

export function toggleEditing(
  state: EditorModeState,
  compact: boolean,
): EditorModeState {
  const active = compact ? state.isEditing : state.isPanelOpen;

  return active ? VIEW_EDITOR_MODE : enterEditMode(compact);
}

export function openSettingsPanel(state: EditorModeState): EditorModeState {
  return { ...state, isPanelOpen: true };
}

export function closeSettingsPanel(
  state: EditorModeState,
  compact: boolean,
): EditorModeState {
  if (compact) {
    return { ...state, isPanelOpen: false };
  }

  return VIEW_EDITOR_MODE;
}
