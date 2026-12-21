"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react";

import { pickAvatarAsync } from "@/features/home/helpers/avatarPicker";
import {
  getCardRect,
  type CardSize,
  type GridCard,
  type GridLayout,
  type GridMetrics,
} from "@/features/home/helpers/gridLayout";
import type {
  ProfileAvatar,
  ProfileData,
} from "@/features/home/helpers/profile";
import { getScrollOffsetToReveal } from "@/features/home/helpers/scrollIntoView";
import type { WidgetOverlayProps } from "@/features/home/widgets/definition";
import { getWidgetDefinition } from "@/features/home/widgets/definitions";
import { getWidget } from "@/features/home/widgets/homeWidget";
import { WIDGET_MODELS } from "@/features/home/widgets/models";
import type {
  HomeWidget,
  WidgetMap,
  WidgetType,
} from "@/features/home/widgets/types";

export type FocusUrlRequest = {
  cardId: string;
  token: number;
};

export type HomeEditorGrid = {
  cards: GridCard[];
  layout: GridLayout;
  metrics: GridMetrics;
  addCard: () => string;
  setCardSize: (cardId: string, size: CardSize) => void;
  removeCard: (cardId: string) => void;
};

export type HomeEditorWidgets = {
  widgets: WidgetMap;
  updateWidget: (cardId: string, widget: HomeWidget) => void;
  normalizeWidgets: () => void;
  removeWidget: (cardId: string) => void;
};

export type HomeEditorProfile = {
  profile: ProfileData;
  updateProfile: (next: ProfileData) => void;
  trimTextEnds: () => void;
};

export type HomeEditorArgs = {
  isPanelOpen: boolean;
  setIsPanelOpen: (open: boolean) => void;
  grid: HomeEditorGrid;
  widgets: HomeEditorWidgets;
  profile: HomeEditorProfile;
  scrollRef: RefObject<HTMLDivElement | null>;
  gridOffsetY: number;
  setMobilePreview: (active: boolean) => void;
};

export type HomeEditor = {
  isPanelOpen: boolean;
  isAddMenuOpen: boolean;
  activeCardId: string | null;
  focusUrlRequest: FocusUrlRequest | null;
  deleteCardId: string | null;
  overlayCard: GridCard | null;
  overlayWidget: HomeWidget | null;
  overlaySelection: number | null;
  Overlay: ComponentType<WidgetOverlayProps<HomeWidget>> | undefined;
  avatarEditor: { uri: string } | null;
  handleOpenAddMenu: () => void;
  handleCloseAddMenu: () => void;
  handleActivateCard: (cardId: string) => void;
  handlePressLink: () => void;
  handleOpenOverlay: (cardId: string, selection?: number) => void;
  handleRequestDelete: (cardId: string) => void;
  handleCloseOverlay: () => void;
  handlePickAvatar: () => Promise<void>;
  handleApplyAvatar: (avatar: ProfileAvatar) => void;
  handleCancelAvatar: () => void;
  handlePanelOpenChange: (open: boolean) => void;
  handleSelectWidget: (type: WidgetType) => void;
  handleConfirmDelete: () => void;
  handleCancelDelete: () => void;
};

export default function useHomeEditor({
  isPanelOpen,
  setIsPanelOpen,
  grid,
  widgets: widgetStore,
  profile: profileStore,
  scrollRef,
  gridOffsetY,
  setMobilePreview,
}: HomeEditorArgs): HomeEditor {
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [deleteCardId, setDeleteCardId] = useState<string | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [focusUrlRequest, setFocusUrlRequest] =
    useState<FocusUrlRequest | null>(null);
  const [overlayCardId, setOverlayCardId] = useState<string | null>(null);
  const [overlaySelection, setOverlaySelection] = useState<number | null>(null);
  const [avatarEditor, setAvatarEditor] = useState<{ uri: string } | null>(
    null,
  );
  const pendingRevealCardId = useRef<string | null>(null);

  const { cards, layout, metrics, addCard, setCardSize, removeCard } = grid;
  const { widgets, updateWidget, normalizeWidgets, removeWidget } = widgetStore;
  const { profile, updateProfile, trimTextEnds } = profileStore;

  const handleOpenAddMenu = useCallback(() => {
    if (typeof document !== "undefined") {
      (document.activeElement as HTMLElement | null)?.blur();
    }

    setIsAddMenuOpen(true);
  }, []);

  const handleCloseAddMenu = useCallback(() => {
    setIsAddMenuOpen(false);
  }, []);

  const handleActivateCard = useCallback((cardId: string) => {
    setActiveCardId(cardId);
  }, []);

  const handlePressLink = useCallback(() => {
    if (!activeCardId) {
      return;
    }

    setFocusUrlRequest((current) => ({
      cardId: activeCardId,
      token: (current?.cardId === activeCardId ? current.token : 0) + 1,
    }));
  }, [activeCardId]);

  const handleOpenOverlay = useCallback(
    (cardId: string, selection?: number) => {
      setActiveCardId(cardId);
      setOverlaySelection(selection ?? null);
      setOverlayCardId(cardId);
    },
    [],
  );

  const handleRequestDelete = useCallback((cardId: string) => {
    setDeleteCardId(cardId);
  }, []);

  const handleCloseOverlay = useCallback(() => {
    setOverlayCardId(null);
    setOverlaySelection(null);
  }, []);

  const handlePickAvatar = useCallback(async () => {
    try {
      const avatar = await pickAvatarAsync();

      if (avatar) {
        setAvatarEditor({ uri: avatar.uri });
      }
    } catch {
      // Keep the current avatar when the picker cannot open.
    }
  }, []);

  const handleApplyAvatar = useCallback(
    (avatar: ProfileAvatar) => {
      updateProfile({ ...profile, avatar });
      setAvatarEditor(null);
    },
    [profile, updateProfile],
  );

  const handleCancelAvatar = useCallback(() => {
    setAvatarEditor(null);
  }, []);

  const handlePanelOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        setIsPanelOpen(true);
        setActiveCardId(cards[0]?.id ?? null);
        return;
      }

      normalizeWidgets();
      trimTextEnds();
      setMobilePreview(false);
      setIsPanelOpen(false);
      setActiveCardId(null);
      setFocusUrlRequest(null);
      setOverlayCardId(null);
      setOverlaySelection(null);
      setAvatarEditor(null);
    },
    [cards, normalizeWidgets, setIsPanelOpen, setMobilePreview, trimTextEnds],
  );

  const handleSelectWidget = useCallback(
    (type: WidgetType) => {
      const model = WIDGET_MODELS[type];
      const cardId = addCard();
      pendingRevealCardId.current = cardId;

      if (model.defaultSize) {
        setCardSize(cardId, model.defaultSize);
      }

      updateWidget(cardId, model.createData());

      if (model.focusOnCreate) {
        setFocusUrlRequest({ cardId, token: 1 });
      }

      setIsAddMenuOpen(false);
      setIsPanelOpen(true);
      setActiveCardId(cardId);
    },
    [addCard, setCardSize, setIsPanelOpen, updateWidget],
  );

  useEffect(() => {
    const cardId = pendingRevealCardId.current;

    if (!cardId) {
      return;
    }

    const placement = layout.placements.find((item) => item.id === cardId);

    if (!placement) {
      return;
    }

    pendingRevealCardId.current = null;

    const element = scrollRef.current;

    if (!element) {
      return;
    }

    const currentOffset = element.scrollTop;
    const rect = getCardRect(placement, metrics);
    const targetOffset = getScrollOffsetToReveal(
      { ...rect, y: rect.y + gridOffsetY },
      element.clientHeight,
      currentOffset,
    );

    if (targetOffset === currentOffset) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      element.scrollTo({ top: targetOffset, behavior: "smooth" });
    });

    return () => cancelAnimationFrame(frame);
  }, [gridOffsetY, layout, metrics]);

  const handleConfirmDelete = useCallback(() => {
    if (!deleteCardId) {
      return;
    }

    removeCard(deleteCardId);
    removeWidget(deleteCardId);
    setDeleteCardId(null);
    setActiveCardId(null);
    setFocusUrlRequest(null);
    setOverlayCardId(null);
    setOverlaySelection(null);
  }, [deleteCardId, removeCard, removeWidget]);

  const handleCancelDelete = useCallback(() => {
    setDeleteCardId(null);
  }, []);

  const overlayCard = overlayCardId
    ? (cards.find((card) => card.id === overlayCardId) ?? null)
    : null;
  const overlayWidget = overlayCard ? getWidget(widgets, overlayCard.id) : null;
  const Overlay = overlayWidget
    ? getWidgetDefinition(overlayWidget).Overlay
    : undefined;

  return {
    isPanelOpen,
    isAddMenuOpen,
    activeCardId,
    focusUrlRequest,
    deleteCardId,
    overlayCard,
    overlayWidget,
    overlaySelection,
    Overlay,
    avatarEditor,
    handleOpenAddMenu,
    handleCloseAddMenu,
    handleActivateCard,
    handlePressLink,
    handleOpenOverlay,
    handleRequestDelete,
    handleCloseOverlay,
    handlePickAvatar,
    handleApplyAvatar,
    handleCancelAvatar,
    handlePanelOpenChange,
    handleSelectWidget,
    handleConfirmDelete,
    handleCancelDelete,
  };
}
