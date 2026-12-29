import { Music } from "lucide-react";

import type { WidgetDefinition } from "@/features/home/widgets/definition";
import { musicModel } from "@/features/home/widgets/music/model";
import MusicToolbarActions from "@/features/home/widgets/music/MusicToolbarActions";
import MusicWidget from "@/features/home/widgets/music/MusicWidget";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";

export const musicDefinition = {
  ...musicModel,
  Icon: Music,
  Body: MusicWidget,
  ToolbarActions: MusicToolbarActions,
  getInstanceKey: (widget) => widget.uri,
} satisfies WidgetDefinition<MusicWidgetData>;
