export type PlaylistTrack = {
  uri: string;
  title?: string;
  artist?: string;
  cover?: string;
};

export type PlaylistWidgetData = {
  type: "playlist";
  tracks: PlaylistTrack[];
};
