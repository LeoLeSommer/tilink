import { ListMusic } from "lucide-react";

import type { WidgetDefinition } from "@/features/home/widgets/definition";
import { playlistModel } from "@/features/home/widgets/playlist/model";
import PlaylistOverlay from "@/features/home/widgets/playlist/PlaylistOverlay";
import PlaylistToolbarActions from "@/features/home/widgets/playlist/PlaylistToolbarActions";
import PlaylistWidget from "@/features/home/widgets/playlist/PlaylistWidget";
import type { PlaylistWidgetData } from "@/features/home/widgets/playlist/types";

export const playlistDefinition = {
  ...playlistModel,
  Icon: ListMusic,
  Body: PlaylistWidget,
  ToolbarActions: PlaylistToolbarActions,
  Overlay: PlaylistOverlay,
} satisfies WidgetDefinition<PlaylistWidgetData>;
