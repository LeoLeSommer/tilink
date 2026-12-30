use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

use serde::{Deserialize, Serialize};
use url::Url;

pub const CURRENT_SCHEMA_VERSION: i16 = 1;

const MAX_DOCUMENT_BYTES: usize = 256 * 1024;
const MAX_CARDS: usize = 64;
const MAX_TEXT: usize = 2_000;
const MAX_NAME: usize = 200;
const MAX_ALT: usize = 200;
const MAX_URL: usize = 2_048;
const MAX_GALLERY_IMAGES: usize = 24;
const FREE_GALLERY_IMAGES: usize = 8;
const PLAYLIST_MAX_TRACKS: usize = 20;
const FREE_PLAYLIST_TRACKS: usize = 3;
const CARD_SIZES: &[&str] = &["1x1", "2x2", "2x4", "4x2", "4x4"];

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, laravel::db::Json)]
pub struct PageDocument {
    pub profile: Profile,
    pub theme: ThemeSettings,
    pub layouts: Layouts,
    pub widgets: BTreeMap<String, Widget>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub name: String,
    pub description: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub avatar: Option<ProfileAvatar>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileAvatar {
    pub uri: String,
    pub scale: f64,
    pub offset_x: f64,
    pub offset_y: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub aspect_ratio: Option<f64>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemeSettings {
    pub theme_id: String,
    pub mode: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tint: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tint_hue: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wallpaper: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ThemeSettingsRepr {
    theme_id: String,
    mode: String,
    #[serde(default)]
    tint: Option<String>,
    #[serde(default)]
    tint_hue: Option<i32>,
    #[serde(default)]
    tints: BTreeMap<String, String>,
    #[serde(default)]
    tint_hues: BTreeMap<String, i32>,
    #[serde(default)]
    wallpaper: Option<String>,
}

impl<'de> Deserialize<'de> for ThemeSettings {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        let repr = ThemeSettingsRepr::deserialize(deserializer)?;
        let mut settings = ThemeSettings {
            theme_id: repr.theme_id,
            mode: repr.mode,
            tint: repr.tint,
            tint_hue: repr.tint_hue,
            wallpaper: repr.wallpaper,
        };

        if settings.tint.is_none() && settings.tint_hue.is_none() {
            settings.migrate_legacy_tints(&repr.tints, &repr.tint_hues);
        }

        Ok(settings)
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Layouts {
    pub mobile: Option<Vec<GridCard>>,
    pub desktop: Option<Vec<GridCard>>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct GridCard {
    pub id: String,
    pub size: String,
    pub x: i32,
    pub y: i32,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case", rename_all_fields = "camelCase")]
pub enum Widget {
    Text {
        text: String,
    },
    Link {
        url: String,
        label: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        image: Option<WidgetImage>,
    },
    Image {
        uri: String,
        scale: f64,
        offset_x: f64,
        offset_y: f64,
        aspect_ratio: f64,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        alt: Option<String>,
    },
    Video {
        uri: String,
        #[serde(default, rename = "loop")]
        loop_video: bool,
    },
    Youtube {
        url: String,
    },
    Bandcamp {
        url: String,
        item_id: String,
        item_type: BandcampItemType,
    },
    Spotify {
        url: String,
    },
    Deezer {
        url: String,
    },
    AppleMusic {
        url: String,
    },
    Gallery {
        images: Vec<String>,
    },
    Music {
        uri: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        title: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        artist: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        cover: Option<String>,
    },
    Playlist {
        tracks: Vec<PlaylistTrack>,
    },
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaylistTrack {
    pub uri: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artist: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cover: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetImage {
    pub uri: String,
    pub scale: f64,
    pub offset_x: f64,
    pub offset_y: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BandcampItemType {
    Album,
    Track,
}

#[derive(Clone, Debug, Serialize)]
pub struct ThemeBoot {
    pub id: String,
    pub tint: Option<String>,
    pub mode: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ThemeRegistry {
    themes: Vec<String>,
    premium_themes: Vec<String>,
    tints: Vec<String>,
    default_theme: String,
    default_mode: String,
    default_tints: BTreeMap<String, String>,
    fixed_modes: BTreeMap<String, String>,
}

fn registry() -> &'static ThemeRegistry {
    static REGISTRY: OnceLock<ThemeRegistry> = OnceLock::new();

    REGISTRY.get_or_init(|| {
        serde_json::from_str(include_str!("../../resources/js/themes/registry.json"))
            .expect("the theme registry must be valid JSON")
    })
}

const SEED_MOBILE: [(&str, &str, i32, i32); 9] = [
    ("card-9", "2x4", 0, 0),
    ("card-1", "2x2", 2, 0),
    ("card-12", "1x1", 2, 2),
    ("card-13", "1x1", 3, 2),
    ("card-14", "1x1", 2, 3),
    ("card-15", "1x1", 3, 3),
    ("card-11", "4x2", 0, 4),
    ("card-10", "4x2", 0, 6),
    ("card-16", "4x4", 0, 8),
];

const SEED_DESKTOP: [(&str, &str, i32, i32); 9] = [
    ("card-1", "2x2", 0, 0),
    ("card-9", "2x4", 2, 0),
    ("card-11", "4x2", 4, 0),
    ("card-12", "1x1", 0, 2),
    ("card-13", "1x1", 1, 2),
    ("card-14", "1x1", 0, 3),
    ("card-15", "1x1", 1, 3),
    ("card-10", "4x2", 0, 4),
    ("card-16", "4x4", 4, 2),
];

const SEED_LINKS: [(&str, &str, &str); 4] = [
    ("card-12", "https://www.instagram.com/", ""),
    ("card-13", "https://www.tiktok.com/fr/", ""),
    ("card-14", "https://www.facebook.com/", ""),
    ("card-15", "https://www.linkedin.com/feed/", ""),
];

impl Default for PageDocument {
    fn default() -> Self {
        let registry = registry();
        let mut widgets = BTreeMap::new();

        widgets.insert(
            "card-1".to_owned(),
            Widget::Text {
                text: "Exprimez votre vibe !".to_owned(),
            },
        );
        widgets.insert(
            "card-9".to_owned(),
            Widget::Image {
                uri: "/examples/image.png".to_owned(),
                scale: 1.0,
                offset_x: 0.0,
                offset_y: 0.0,
                aspect_ratio: 0.5,
                alt: None,
            },
        );
        widgets.insert(
            "card-11".to_owned(),
            Widget::Video {
                uri: "/examples/video.mp4".to_owned(),
                loop_video: true,
            },
        );
        widgets.insert(
            "card-10".to_owned(),
            Widget::Link {
                url: "https://fr.pinterest.com/".to_owned(),
                label: "Partagez vos réseaux".to_owned(),
                image: None,
            },
        );

        for (id, url, label) in SEED_LINKS {
            widgets.insert(
                id.to_owned(),
                Widget::Link {
                    url: url.to_owned(),
                    label: label.to_owned(),
                    image: None,
                },
            );
        }

        widgets.insert(
            "card-16".to_owned(),
            Widget::Spotify {
                url: "https://open.spotify.com/intl-fr/playlist/37i9dQZF1DWVuV87wUBNwc".to_owned(),
            },
        );

        Self {
            profile: Profile::default(),
            theme: ThemeSettings {
                theme_id: registry.default_theme.clone(),
                mode: registry.default_mode.clone(),
                tint: None,
                tint_hue: None,
                wallpaper: None,
            },
            layouts: Layouts {
                mobile: Some(seed_cards(&SEED_MOBILE)),
                desktop: Some(seed_cards(&SEED_DESKTOP)),
            },
            widgets,
        }
    }
}

impl ThemeSettings {
    pub fn boot(&self) -> ThemeBoot {
        let registry = registry();
        let theme_id = if registry.themes.iter().any(|id| id == &self.theme_id) {
            self.theme_id.clone()
        } else {
            registry.default_theme.clone()
        };
        let mode = registry
            .fixed_modes
            .get(&theme_id)
            .cloned()
            .unwrap_or_else(|| match self.mode.as_str() {
                "light" | "dark" => self.mode.clone(),
                _ => registry.default_mode.clone(),
            });
        let tint = if self.tint_hue.is_some() {
            None
        } else {
            self.tint
                .as_ref()
                .filter(|tint| registry.tints.iter().any(|id| id == *tint))
                .cloned()
                .or_else(|| registry.default_tints.get(&theme_id).cloned())
        };

        ThemeBoot {
            id: theme_id,
            tint,
            mode,
        }
    }

    /// Read-time view for a non-Premium owner: a premium theme falls back to the
    /// registry default and the wallpaper is dropped; the stored settings are untouched.
    pub fn for_plan(&self, premium: bool) -> Self {
        if premium {
            return self.clone();
        }

        let registry = registry();
        let mut settings = self.clone();

        if registry.premium_themes.iter().any(|id| id == &settings.theme_id) {
            settings.theme_id = registry.default_theme.clone();
        }

        settings.wallpaper = None;
        settings
    }

    fn migrate_legacy_tints(&mut self, tints: &BTreeMap<String, String>, tint_hues: &BTreeMap<String, i32>) {
        if tints.is_empty() && tint_hues.is_empty() {
            return;
        }

        let registry = registry();
        let theme_id = self.theme_id.clone();
        let Some(default_tint) = registry.default_tints.get(&theme_id) else {
            return;
        };

        if let Some(hue) = tint_hues.get(&theme_id).copied().filter(|hue| (0..=359).contains(hue)) {
            self.tint_hue = Some(hue);
        } else if let Some(tint) = tints
            .get(&theme_id)
            .filter(|tint| registry.tints.iter().any(|id| id == *tint))
        {
            self.tint = Some(tint.clone());
        } else {
            self.tint = Some(default_tint.clone());
        }
    }
}

impl PageDocument {
    /// The validated HTTP(S) destination of a card, when it holds a link widget.
    pub fn link_url(&self, card_id: &str) -> Option<&str> {
        match self.widgets.get(card_id)? {
            Widget::Link { url, .. } if is_http_url(url) => Some(url),
            _ => None,
        }
    }

    /// Trim optional image descriptions so blank values are stored as absent.
    pub fn normalize(&mut self) {
        for widget in self.widgets.values_mut() {
            match widget {
                Widget::Image { alt, .. } => {
                    *alt = trim_optional(alt.as_deref());
                }
                Widget::Music {
                    title, artist, cover, ..
                } => {
                    *title = trim_optional(title.as_deref());
                    *artist = trim_optional(artist.as_deref());
                    *cover = trim_optional(cover.as_deref());
                }
                Widget::Playlist { tracks } => {
                    for track in tracks {
                        track.title = trim_optional(track.title.as_deref());
                        track.artist = trim_optional(track.artist.as_deref());
                        track.cover = trim_optional(track.cover.as_deref());
                    }
                }
                _ => {}
            }
        }
    }

    /// Read-time view for a non-Premium owner; never persisted. Video cards are
    /// stripped from the widgets and from both layouts, galleries keep their
    /// first free-plan images and playlists keep their first free-plan tracks.
    pub fn for_plan(&self, premium: bool) -> Self {
        if premium {
            return self.clone();
        }

        let mut document = self.clone();
        document.theme = self.theme.for_plan(false);

        let hidden: BTreeSet<String> = document
            .widgets
            .iter()
            .filter(|(_, widget)| matches!(widget, Widget::Video { .. }))
            .map(|(card_id, _)| card_id.clone())
            .collect();
        document.widgets.retain(|card_id, _| !hidden.contains(card_id));

        for widget in document.widgets.values_mut() {
            match widget {
                Widget::Gallery { images } if images.len() > FREE_GALLERY_IMAGES => {
                    images.truncate(FREE_GALLERY_IMAGES);
                }
                Widget::Playlist { tracks } if tracks.len() > FREE_PLAYLIST_TRACKS => {
                    tracks.truncate(FREE_PLAYLIST_TRACKS);
                }
                _ => {}
            }
        }

        for cards in [&mut document.layouts.mobile, &mut document.layouts.desktop]
            .into_iter()
            .flatten()
        {
            cards.retain(|card| !hidden.contains(&card.id));
        }

        document
    }

    pub fn validate(&self, premium: bool, previous: Option<&PageDocument>) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        self.profile.validate(&mut errors);
        self.theme.validate(premium, &mut errors);

        let mobile_ids = self
            .layouts
            .mobile
            .as_ref()
            .map(|cards| validate_cards(cards, "layouts.mobile", &mut errors));
        let desktop_ids = self
            .layouts
            .desktop
            .as_ref()
            .map(|cards| validate_cards(cards, "layouts.desktop", &mut errors));
        let widget_ids = self.widgets.keys().cloned().collect::<BTreeSet<_>>();

        if widget_ids.len() > MAX_CARDS {
            errors.push("widgets: too many widgets".to_owned());
        }

        if let (Some(mobile_ids), Some(desktop_ids)) = (&mobile_ids, &desktop_ids)
            && mobile_ids != desktop_ids
        {
            errors.push("layouts: card ids must match between mobile and desktop".to_owned());
        }

        for ids in [mobile_ids, desktop_ids].into_iter().flatten() {
            if ids != widget_ids {
                errors.push("widgets: every card must have exactly one widget".to_owned());
            }
        }

        for (card_id, widget) in &self.widgets {
            let preserved = previous
                .and_then(|previous| previous.widgets.get(card_id))
                .is_some_and(|stored| stored == widget);

            widget.validate(card_id, premium, preserved, &mut errors);
        }

        if serde_json::to_vec(self).map_or(true, |bytes| bytes.len() > MAX_DOCUMENT_BYTES) {
            errors.push("document: too large".to_owned());
        }

        if errors.is_empty() { Ok(()) } else { Err(errors) }
    }
}

impl Profile {
    fn validate(&self, errors: &mut Vec<String>) {
        if self.name.chars().count() > MAX_NAME {
            errors.push("profile.name: too long".to_owned());
        }

        if self.description.chars().count() > MAX_TEXT {
            errors.push("profile.description: too long".to_owned());
        }

        if let Some(avatar) = &self.avatar {
            validate_uri(&avatar.uri, false, "profile.avatar.uri", errors);

            if !(1.0..=4.0).contains(&avatar.scale) {
                errors.push("profile.avatar.scale: out of range".to_owned());
            }

            if !(-10.0..=10.0).contains(&avatar.offset_x) || !(-10.0..=10.0).contains(&avatar.offset_y) {
                errors.push("profile.avatar.offset: out of range".to_owned());
            }

            if avatar.aspect_ratio.is_some_and(|ratio| !(0.05..=20.0).contains(&ratio)) {
                errors.push("profile.avatar.aspectRatio: out of range".to_owned());
            }
        }
    }
}

impl ThemeSettings {
    fn validate(&self, premium: bool, errors: &mut Vec<String>) {
        let registry = registry();

        if !registry.themes.iter().any(|id| id == &self.theme_id) {
            errors.push("theme.themeId: unknown theme".to_owned());
        } else if !premium && registry.premium_themes.iter().any(|id| id == &self.theme_id) {
            errors.push("theme.themeId: premium required".to_owned());
        }

        if !matches!(self.mode.as_str(), "light" | "dark") {
            errors.push("theme.mode: must be light or dark".to_owned());
        }

        if let Some(tint) = &self.tint
            && !registry.tints.iter().any(|id| id == tint)
        {
            errors.push("theme.tint: unknown tint".to_owned());
        }

        if let Some(hue) = self.tint_hue {
            if !(0..=359).contains(&hue) {
                errors.push("theme.tintHue: out of range".to_owned());
            }

            if self.tint.is_some() {
                errors.push("theme.tintHue: conflicts with tint".to_owned());
            }
        }

        if let Some(wallpaper) = &self.wallpaper {
            if !premium {
                errors.push("theme.wallpaper: premium required".to_owned());
            }

            validate_uri(wallpaper, false, "theme.wallpaper", errors);
        }
    }
}

impl Widget {
    fn validate(&self, card_id: &str, premium: bool, preserved: bool, errors: &mut Vec<String>) {
        let path = |field: &str| format!("widgets.{card_id}.{field}");

        match self {
            Self::Text { text } => {
                if text.chars().count() > MAX_TEXT {
                    errors.push(format!("{}: too long", path("text")));
                }
            }
            Self::Link { url, label, image } => {
                validate_http_url(url, &path("url"), errors);

                if label.chars().count() > MAX_NAME {
                    errors.push(format!("{}: too long", path("label")));
                }

                if let Some(image) = image {
                    validate_uri(&image.uri, false, &path("image.uri"), errors);

                    if !(1.0..=4.0).contains(&image.scale)
                        || !(-10.0..=10.0).contains(&image.offset_x)
                        || !(-10.0..=10.0).contains(&image.offset_y)
                    {
                        errors.push(format!("{}: out of range", path("image")));
                    }
                }
            }
            Self::Image {
                uri,
                scale,
                offset_x,
                offset_y,
                aspect_ratio,
                alt,
            } => {
                validate_uri(uri, true, &path("uri"), errors);

                if !(1.0..=4.0).contains(scale)
                    || !(-10.0..=10.0).contains(offset_x)
                    || !(-10.0..=10.0).contains(offset_y)
                    || !(0.05..=20.0).contains(aspect_ratio)
                {
                    errors.push(format!("{}: out of range", path("transform")));
                }

                if alt.as_deref().is_some_and(|alt| alt.chars().count() > MAX_ALT) {
                    errors.push(format!("{}: too long", path("alt")));
                }
            }
            Self::Video { uri, loop_video: _ } => {
                if !premium && !preserved {
                    errors.push(format!("widgets.{card_id}: premium required"));
                }

                validate_uri(uri, true, &path("uri"), errors);
            }
            Self::Youtube { url } | Self::Spotify { url } | Self::Deezer { url } | Self::AppleMusic { url } => {
                validate_http_url(url, &path("url"), errors);
            }
            Self::Bandcamp {
                url,
                item_id,
                item_type: _,
            } => {
                validate_http_url(url, &path("url"), errors);

                if item_id.is_empty() || item_id.chars().count() > 128 {
                    errors.push(format!("{}: invalid item id", path("itemId")));
                }
            }
            Self::Gallery { images } => {
                if images.is_empty() {
                    errors.push(format!("{}: required", path("images")));
                }

                if !premium && !preserved && images.len() > FREE_GALLERY_IMAGES {
                    errors.push(format!(
                        "{}: free plan allows up to {FREE_GALLERY_IMAGES} images",
                        path("images")
                    ));
                } else if images.len() > MAX_GALLERY_IMAGES {
                    errors.push(format!("{}: too many images", path("images")));
                }

                for (index, uri) in images.iter().enumerate() {
                    validate_uri(uri, false, &path(&format!("images.{index}")), errors);
                }
            }
            Self::Music {
                uri,
                title,
                artist,
                cover,
            } => {
                validate_uri(uri, true, &path("uri"), errors);

                if title.as_deref().is_some_and(|title| title.chars().count() > MAX_NAME) {
                    errors.push(format!("{}: too long", path("title")));
                }

                if artist
                    .as_deref()
                    .is_some_and(|artist| artist.chars().count() > MAX_NAME)
                {
                    errors.push(format!("{}: too long", path("artist")));
                }

                if let Some(cover) = cover {
                    validate_uri(cover, false, &path("cover"), errors);
                }
            }
            Self::Playlist { tracks } => {
                if !premium && !preserved && tracks.len() > FREE_PLAYLIST_TRACKS {
                    errors.push(format!(
                        "{}: free plan allows up to {FREE_PLAYLIST_TRACKS} tracks",
                        path("tracks")
                    ));
                } else if tracks.len() > PLAYLIST_MAX_TRACKS {
                    errors.push(format!("{}: too many tracks", path("tracks")));
                }

                for (index, track) in tracks.iter().enumerate() {
                    validate_uri(&track.uri, false, &path(&format!("tracks.{index}.uri")), errors);

                    if track
                        .title
                        .as_deref()
                        .is_some_and(|title| title.chars().count() > MAX_NAME)
                    {
                        errors.push(format!("{}: too long", path(&format!("tracks.{index}.title"))));
                    }

                    if track
                        .artist
                        .as_deref()
                        .is_some_and(|artist| artist.chars().count() > MAX_NAME)
                    {
                        errors.push(format!("{}: too long", path(&format!("tracks.{index}.artist"))));
                    }

                    if let Some(cover) = &track.cover {
                        validate_uri(cover, false, &path(&format!("tracks.{index}.cover")), errors);
                    }
                }
            }
        }
    }
}

fn trim_optional(value: Option<&str>) -> Option<String> {
    value
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_owned)
}

fn seed_cards(rows: &[(&str, &str, i32, i32)]) -> Vec<GridCard> {
    rows.iter()
        .map(|(id, size, x, y)| GridCard {
            id: (*id).to_owned(),
            size: (*size).to_owned(),
            x: *x,
            y: *y,
        })
        .collect()
}

fn validate_cards(cards: &[GridCard], label: &str, errors: &mut Vec<String>) -> BTreeSet<String> {
    let mut ids = BTreeSet::new();

    if cards.len() > MAX_CARDS {
        errors.push(format!("{label}: too many cards"));
    }

    for card in cards {
        if !is_card_id(&card.id) {
            errors.push(format!("{label}.{}.id: invalid", card.id));
        }

        if !ids.insert(card.id.clone()) {
            errors.push(format!("{label}.{}.id: duplicate", card.id));
        }

        if !CARD_SIZES.contains(&card.size.as_str()) {
            errors.push(format!("{label}.{}.size: invalid", card.id));
        }

        if !(0..=64).contains(&card.x) || !(0..=64).contains(&card.y) {
            errors.push(format!("{label}.{}.position: out of range", card.id));
        }
    }

    ids
}

fn is_card_id(id: &str) -> bool {
    id.strip_prefix("card-")
        .is_some_and(|suffix| !suffix.is_empty() && suffix.chars().all(|c| c.is_ascii_digit()))
}

fn validate_http_url(value: &str, label: &str, errors: &mut Vec<String>) {
    if value.chars().count() > MAX_URL || !is_http_url(value) {
        errors.push(format!("{label}: must be an http(s) URL"));
    }
}

fn is_http_url(value: &str) -> bool {
    Url::parse(value).is_ok_and(|url| matches!(url.scheme(), "http" | "https"))
}

fn validate_uri(value: &str, allow_empty: bool, label: &str, errors: &mut Vec<String>) {
    if value.is_empty() {
        if !allow_empty {
            errors.push(format!("{label}: required"));
        }

        return;
    }

    if value.chars().count() > MAX_URL {
        errors.push(format!("{label}: too long"));
        return;
    }

    if !is_media_uri(value) && !is_http_url(value) && !is_public_path(value) {
        errors.push(format!("{label}: must be a media:, http(s) or /path URI"));
    }
}

fn is_public_path(value: &str) -> bool {
    value
        .strip_prefix('/')
        .is_some_and(|path| !path.is_empty() && !path.contains("..") && !path.contains("//"))
}

fn is_media_uri(value: &str) -> bool {
    let Some(key) = value.strip_prefix("media:") else {
        return false;
    };

    !key.is_empty()
        && !key.starts_with('/')
        && !key.contains("..")
        && key
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '/' | '_' | '-' | '.'))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_default_document_is_valid() {
        assert!(PageDocument::default().validate(true, None).is_ok());
    }

    #[test]
    fn unknown_themes_are_rejected() {
        let mut document = PageDocument::default();
        document.theme.theme_id = "unknown".to_owned();

        assert!(document.validate(true, None).is_err());
    }

    #[test]
    fn widgets_must_match_cards() {
        let mut document = PageDocument::default();
        document.widgets.remove("card-1");

        assert!(document.validate(true, None).is_err());
    }

    #[test]
    fn script_urls_are_rejected() {
        let mut document = PageDocument::default();
        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Youtube {
                url: "javascript:alert(1)".to_owned(),
            },
        );

        assert!(document.validate(true, None).is_err());
    }

    #[test]
    fn the_boot_uses_fixed_theme_modes() {
        let mut document = PageDocument::default();
        document.theme.theme_id = "pop-punk".to_owned();
        document.theme.mode = "light".to_owned();

        assert_eq!(document.theme.boot().mode, "dark");
    }

    #[test]
    fn video_widgets_default_loop_to_false() {
        let widget: Widget = serde_json::from_str(r#"{"type":"video","uri":"media:clip.mp4"}"#)
            .expect("the widget deserializes without loop");
        assert_eq!(
            widget,
            Widget::Video {
                uri: "media:clip.mp4".to_owned(),
                loop_video: false,
            }
        );

        let looping = Widget::Video {
            uri: "media:clip.mp4".to_owned(),
            loop_video: true,
        };
        let json = serde_json::to_string(&looping).expect("the widget serializes");
        assert!(json.contains("\"loop\":true"));
        let round_trip: Widget = serde_json::from_str(&json).expect("the widget deserializes");
        assert_eq!(round_trip, looping);
    }

    #[test]
    fn gallery_widgets_accept_valid_image_uris() {
        let mut document = PageDocument::default();
        let widget = Widget::Gallery {
            images: vec![
                "media:photos/one.jpg".to_owned(),
                "https://example.com/two.png".to_owned(),
            ],
        };
        document.widgets.insert("card-1".to_owned(), widget.clone());

        assert!(document.validate(true, None).is_ok());

        let json = serde_json::to_string(&widget).expect("the widget serializes");
        assert!(json.contains("\"type\":\"gallery\""));
        let round_trip: Widget = serde_json::from_str(&json).expect("the widget deserializes");
        assert_eq!(round_trip, widget);
    }

    #[test]
    fn gallery_widgets_reject_an_empty_image_list() {
        let mut document = PageDocument::default();
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: Vec::new() });

        assert!(document.validate(true, None).is_err());
    }

    #[test]
    fn gallery_widgets_reject_more_than_twenty_four_images() {
        let mut document = PageDocument::default();
        let images = (0..=MAX_GALLERY_IMAGES)
            .map(|index| format!("media:photos/{index}.jpg"))
            .collect();
        document.widgets.insert("card-1".to_owned(), Widget::Gallery { images });

        assert!(document.validate(true, None).is_err());
    }

    #[test]
    fn layouts_accept_missing_values() {
        let layouts: Layouts = serde_json::from_str(r#"{"mobile":null}"#).expect("the layouts deserialize");
        assert!(layouts.mobile.is_none());
        assert!(layouts.desktop.is_none());

        let missing: Layouts = serde_json::from_str(r#"{}"#).expect("empty layouts are optional");
        assert!(missing.mobile.is_none());
        assert!(missing.desktop.is_none());
    }

    #[test]
    fn layouts_round_trip_optional_cards() {
        let layouts = Layouts {
            mobile: Some(vec![GridCard {
                id: "card-1".to_owned(),
                size: "2x2".to_owned(),
                x: 0,
                y: 0,
            }]),
            desktop: None,
        };
        let json = serde_json::to_string(&layouts).expect("the layouts serialize");

        assert!(json.contains("\"desktop\":null"));
        let round_trip: Layouts = serde_json::from_str(&json).expect("the layouts deserialize");
        assert_eq!(round_trip, layouts);
    }

    #[test]
    fn missing_layouts_are_validated_when_present() {
        let mut document = PageDocument::default();
        document.layouts.desktop = None;
        assert!(document.validate(true, None).is_ok());

        document.layouts.mobile = None;
        assert!(document.validate(true, None).is_ok());

        document.layouts.mobile = Some(Vec::new());
        assert!(document.validate(true, None).is_err());
    }

    #[test]
    fn gallery_widgets_reject_invalid_image_uris() {
        for uri in ["javascript:alert(1)", "", "media:../secret.jpg"] {
            let mut document = PageDocument::default();
            document.widgets.insert(
                "card-1".to_owned(),
                Widget::Gallery {
                    images: vec![uri.to_owned()],
                },
            );

            assert!(document.validate(true, None).is_err(), "{uri} must be rejected");
        }
    }

    #[test]
    fn tint_and_tint_hue_round_trip_under_the_camel_case_keys() {
        let mut document = PageDocument::default();
        document.theme.tint = Some("ocean".to_owned());
        assert!(document.validate(true, None).is_ok());

        let json = serde_json::to_string(&document).expect("the document serializes");
        assert!(json.contains("\"tint\":\"ocean\""));
        assert!(!json.contains("\"tints\""));
        assert!(!json.contains("tintHues"));

        let round_trip: PageDocument = serde_json::from_str(&json).expect("the document deserializes");
        assert_eq!(round_trip, document);

        let mut document = PageDocument::default();
        document.theme.tint_hue = Some(120);
        assert!(document.validate(true, None).is_ok());

        let json = serde_json::to_string(&document).expect("the document serializes");
        assert!(json.contains("\"tintHue\":120"));
        assert!(!json.contains("\"tint\":"));

        let round_trip: PageDocument = serde_json::from_str(&json).expect("the document deserializes");
        assert_eq!(round_trip, document);
    }

    #[test]
    fn new_documents_have_no_global_tint() {
        let document = PageDocument::default();

        assert!(document.theme.tint.is_none());
        assert!(document.theme.tint_hue.is_none());

        let json = serde_json::to_string(&document).expect("the document serializes");
        assert!(!json.contains("\"tint\""));
        assert!(!json.contains("tintHue"));
    }

    #[test]
    fn tint_hues_accept_the_inclusive_bounds() {
        for hue in [0, 359] {
            let mut document = PageDocument::default();
            document.theme.tint_hue = Some(hue);

            assert!(document.validate(true, None).is_ok(), "{hue} must be accepted");
        }
    }

    #[test]
    fn tint_hues_reject_out_of_range_values() {
        for hue in [-1, 360] {
            let mut document = PageDocument::default();
            document.theme.tint_hue = Some(hue);

            let errors = document
                .validate(true, None)
                .expect_err("out of range hues must be rejected");
            assert!(errors.iter().any(|error| error == "theme.tintHue: out of range"));
        }
    }

    #[test]
    fn tint_hues_reject_non_integer_values() {
        assert!(serde_json::from_str::<ThemeSettings>(r#"{"themeId":"basic","mode":"light","tintHue":12.5}"#).is_err());
    }

    #[test]
    fn unknown_tints_are_rejected() {
        let mut document = PageDocument::default();
        document.theme.tint = Some("unknown".to_owned());

        let errors = document
            .validate(true, None)
            .expect_err("unknown tints must be rejected");
        assert!(errors.iter().any(|error| error == "theme.tint: unknown tint"));
    }

    #[test]
    fn tint_and_tint_hue_conflict() {
        let mut document = PageDocument::default();
        document.theme.tint = Some("sage".to_owned());
        document.theme.tint_hue = Some(120);

        let errors = document
            .validate(true, None)
            .expect_err("tint and tintHue are mutually exclusive");
        assert!(errors.iter().any(|error| error == "theme.tintHue: conflicts with tint"));
    }

    #[test]
    fn legacy_documents_migrate_their_active_custom_hue() {
        let settings: ThemeSettings = serde_json::from_value(serde_json::json!({
            "themeId": "dots",
            "mode": "light",
            "tints": { "basic": "sage", "dots": "ocean" },
            "tintHues": { "dots": 210, "basic": 30 }
        }))
        .expect("the legacy settings deserialize");

        assert_eq!(settings.tint, None);
        assert_eq!(settings.tint_hue, Some(210));
    }

    #[test]
    fn legacy_documents_migrate_their_active_preset_tint() {
        let settings: ThemeSettings = serde_json::from_value(serde_json::json!({
            "themeId": "basic",
            "mode": "light",
            "tints": { "basic": "rose", "dots": "ocean" },
            "tintHues": {}
        }))
        .expect("the legacy settings deserialize");

        assert_eq!(settings.tint.as_deref(), Some("rose"));
        assert_eq!(settings.tint_hue, None);
    }

    #[test]
    fn legacy_documents_fall_back_to_the_active_theme_default() {
        let settings: ThemeSettings = serde_json::from_value(serde_json::json!({
            "themeId": "basic",
            "mode": "light",
            "tints": { "dots": "ocean" },
            "tintHues": {}
        }))
        .expect("the legacy settings deserialize");

        assert_eq!(settings.tint.as_deref(), Some("sage"));
        assert_eq!(settings.tint_hue, None);
    }

    #[test]
    fn legacy_documents_with_a_fixed_palette_active_theme_migrate_no_tint() {
        let settings: ThemeSettings = serde_json::from_value(serde_json::json!({
            "themeId": "pop-punk",
            "mode": "dark",
            "tints": { "basic": "sage" },
            "tintHues": { "basic": 210 }
        }))
        .expect("the legacy settings deserialize");

        assert_eq!(settings.tint, None);
        assert_eq!(settings.tint_hue, None);
    }

    #[test]
    fn migrated_documents_serialize_without_legacy_maps_and_validate() {
        let legacy = serde_json::json!({
            "profile": { "name": "Taylor", "description": "" },
            "theme": {
                "themeId": "basic",
                "mode": "light",
                "tints": { "basic": "plum", "dots": "ocean" },
                "tintHues": {}
            },
            "layouts": { "mobile": null, "desktop": null },
            "widgets": {}
        });
        let document: PageDocument = serde_json::from_value(legacy).expect("the legacy document deserializes");

        assert!(document.validate(false, None).is_ok());

        let json = serde_json::to_string(&document).expect("the document serializes");
        assert!(json.contains("\"tint\":\"plum\""));
        assert!(!json.contains("\"tints\""));
        assert!(!json.contains("tintHues"));

        let round_trip: PageDocument = serde_json::from_str(&json).expect("the migrated document deserializes");
        assert_eq!(round_trip, document);
    }

    #[test]
    fn the_boot_resolves_the_effective_preset() {
        let mut theme = ThemeSettings {
            theme_id: "basic".to_owned(),
            mode: "light".to_owned(),
            tint: None,
            tint_hue: None,
            wallpaper: None,
        };
        assert_eq!(theme.boot().tint.as_deref(), Some("sage"));

        theme.tint = Some("ocean".to_owned());
        assert_eq!(theme.boot().tint.as_deref(), Some("ocean"));

        theme.tint = None;
        theme.tint_hue = Some(120);
        assert_eq!(theme.boot().tint, None);

        theme.theme_id = "hippie".to_owned();
        theme.tint_hue = None;
        assert_eq!(theme.boot().tint, None);
    }

    #[test]
    fn pool_keeps_the_stored_mode_without_a_tint() {
        for mode in ["light", "dark"] {
            let theme = ThemeSettings {
                theme_id: "pool".to_owned(),
                mode: mode.to_owned(),
                tint: None,
                tint_hue: None,
                wallpaper: None,
            };
            let boot = theme.boot();

            assert_eq!(boot.id, "pool");
            assert_eq!(boot.mode, mode);
            assert_eq!(boot.tint, None);
        }
    }

    #[test]
    fn beach_keeps_the_stored_mode_without_a_tint() {
        for mode in ["light", "dark"] {
            let mut document = PageDocument::default();
            document.theme.theme_id = "beach".to_owned();
            document.theme.mode = mode.to_owned();

            let boot = document.theme.boot();
            assert_eq!(boot.id, "beach");
            assert_eq!(boot.mode, mode);
            assert_eq!(boot.tint, None);

            assert!(document.validate(true, None).is_ok());
            let errors = document.validate(false, None).expect_err("beach requires Premium");
            assert!(errors.iter().any(|error| error == "theme.themeId: premium required"));
        }
    }

    #[test]
    fn premium_themes_and_wallpapers_require_a_premium_owner() {
        let mut document = PageDocument::default();
        document.theme.theme_id = "pop-punk".to_owned();

        let errors = document
            .validate(false, None)
            .expect_err("premium themes require Premium");
        assert!(errors.iter().any(|error| error == "theme.themeId: premium required"));
        assert!(document.validate(true, None).is_ok());

        let mut document = PageDocument::default();
        document.theme.wallpaper = Some("media:bg.jpg".to_owned());

        let errors = document.validate(false, None).expect_err("wallpapers require Premium");
        assert!(errors.iter().any(|error| error == "theme.wallpaper: premium required"));
        assert!(document.validate(true, None).is_ok());
    }

    #[test]
    fn basic_and_dots_stay_free_themes() {
        for theme_id in ["basic", "dots"] {
            let mut document = PageDocument::default();
            document.theme.theme_id = theme_id.to_owned();

            assert!(document.validate(true, None).is_ok(), "{theme_id} must stay free");
        }

        for theme_id in [
            "stripes",
            "cracks",
            "pop-punk",
            "hippie",
            "aquarelle",
            "pool",
            "cloud",
            "beach",
            "sakura",
            "nocturne",
        ] {
            let mut document = PageDocument::default();
            document.theme.theme_id = theme_id.to_owned();

            let errors = document
                .validate(false, None)
                .expect_err("premium theme must be rejected");
            assert!(
                errors.iter().any(|error| error == "theme.themeId: premium required"),
                "{theme_id} must require Premium"
            );
        }
    }

    #[test]
    fn the_plan_fallback_keeps_the_stored_settings_untouched() {
        let theme = ThemeSettings {
            theme_id: "pop-punk".to_owned(),
            mode: "dark".to_owned(),
            tint: Some("rose".to_owned()),
            tint_hue: None,
            wallpaper: Some("media:bg.jpg".to_owned()),
        };

        let fallback = theme.for_plan(false);
        assert_eq!(fallback.theme_id, "basic");
        assert_eq!(fallback.mode, "dark");
        assert_eq!(fallback.tint.as_deref(), Some("rose"));
        assert_eq!(fallback.wallpaper, None);
        assert_eq!(fallback.boot().id, "basic");
        assert_eq!(theme.theme_id, "pop-punk");
        assert_eq!(theme.wallpaper.as_deref(), Some("media:bg.jpg"));

        assert_eq!(theme.for_plan(true), theme);

        let free = ThemeSettings {
            theme_id: "dots".to_owned(),
            mode: "light".to_owned(),
            tint: None,
            tint_hue: None,
            wallpaper: None,
        };
        assert_eq!(free.for_plan(false), free);
    }

    fn free_document() -> PageDocument {
        let mut document = PageDocument::default();
        document.widgets.remove("card-11");

        for cards in [&mut document.layouts.mobile, &mut document.layouts.desktop]
            .into_iter()
            .flatten()
        {
            cards.retain(|card| card.id != "card-11");
        }

        document
    }

    #[test]
    fn free_videos_require_premium_unless_preserved() {
        let mut document = free_document();
        let video = Widget::Video {
            uri: "media:clip.mp4".to_owned(),
            loop_video: true,
        };
        document.widgets.insert("card-1".to_owned(), video.clone());

        let errors = document.validate(false, None).expect_err("free videos require Premium");
        assert!(errors.iter().any(|error| error == "widgets.card-1: premium required"));
        assert!(document.validate(true, None).is_ok());

        let previous = document.clone();
        assert!(document.validate(false, Some(&previous)).is_ok());

        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Video {
                uri: "media:other.mp4".to_owned(),
                loop_video: true,
            },
        );
        let errors = document
            .validate(false, Some(&previous))
            .expect_err("a modified free video must be rejected");
        assert!(errors.iter().any(|error| error == "widgets.card-1: premium required"));
    }

    #[test]
    fn free_galleries_are_capped_at_eight_images_unless_preserved() {
        let images = |count: usize| {
            (0..count)
                .map(|index| format!("media:photos/{index}.jpg"))
                .collect::<Vec<_>>()
        };

        let mut document = free_document();
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: images(8) });
        assert!(document.validate(false, None).is_ok());

        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: images(9) });
        let errors = document
            .validate(false, None)
            .expect_err("free galleries allow 8 images");
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.images: free plan allows up to 8 images")
        );

        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: images(24) });
        assert!(document.validate(true, None).is_ok());

        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: images(12) });
        let previous = document.clone();
        assert!(document.validate(false, Some(&previous)).is_ok());

        let mut modified = images(12);
        modified[0] = "media:photos/new.jpg".to_owned();
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: modified });
        let errors = document
            .validate(false, Some(&previous))
            .expect_err("a modified oversized free gallery must be rejected");
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.images: free plan allows up to 8 images")
        );
    }

    #[test]
    fn the_plan_fallback_strips_videos_and_truncates_galleries() {
        let mut document = PageDocument::default();
        let images = (0..12)
            .map(|index| format!("media:photos/{index}.jpg"))
            .collect::<Vec<_>>();
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Gallery { images: images.clone() });

        let rendered = document.for_plan(false);
        assert!(!rendered.widgets.contains_key("card-11"));
        for cards in [&rendered.layouts.mobile, &rendered.layouts.desktop]
            .into_iter()
            .flatten()
        {
            assert!(cards.iter().all(|card| card.id != "card-11"));
        }
        assert_eq!(
            rendered.widgets.get("card-1"),
            Some(&Widget::Gallery {
                images: images[..8].to_vec(),
            })
        );

        assert!(document.widgets.contains_key("card-11"));
        assert_eq!(document.widgets.get("card-1"), Some(&Widget::Gallery { images }));
        assert_eq!(document.for_plan(true), document);
    }

    fn image_widget(alt: Option<&str>) -> Widget {
        Widget::Image {
            uri: "/examples/image.png".to_owned(),
            scale: 1.0,
            offset_x: 0.0,
            offset_y: 0.0,
            aspect_ratio: 0.5,
            alt: alt.map(str::to_owned),
        }
    }

    #[test]
    fn image_descriptions_round_trip_and_legacy_documents_load_without_alt() {
        let mut legacy = PageDocument::default();
        legacy.widgets.insert("card-9".to_owned(), image_widget(None));

        let serialized = serde_json::to_value(&legacy).expect("the document serializes");
        assert!(serialized["widgets"]["card-9"].get("alt").is_none());

        let legacy_json = serde_json::json!({
            "type": "image",
            "uri": "/examples/image.png",
            "scale": 1.0,
            "offsetX": 0.0,
            "offsetY": 0.0,
            "aspectRatio": 0.5,
        });
        let parsed: Widget = serde_json::from_value(legacy_json).expect("a legacy image widget loads");
        assert_eq!(parsed, image_widget(None));

        let described = image_widget(Some("A sunset over the sea"));
        let serialized = serde_json::to_value(&described).expect("the widget serializes");
        assert_eq!(serialized["alt"], "A sunset over the sea");
        let round_tripped: Widget = serde_json::from_value(serialized).expect("the widget deserializes");
        assert_eq!(round_tripped, described);
    }

    #[test]
    fn image_descriptions_are_trimmed_and_blank_values_become_absent() {
        let mut document = PageDocument::default();
        document
            .widgets
            .insert("card-9".to_owned(), image_widget(Some("  A sunset over the sea  ")));
        document.normalize();
        assert_eq!(
            document.widgets.get("card-9"),
            Some(&image_widget(Some("A sunset over the sea")))
        );

        document.widgets.insert("card-9".to_owned(), image_widget(Some("   ")));
        document.normalize();
        let widget = document.widgets.get("card-9").expect("the image widget stays");
        assert_eq!(widget, &image_widget(None));
        assert!(
            serde_json::to_value(widget)
                .expect("the widget serializes")
                .get("alt")
                .is_none()
        );
    }

    #[test]
    fn image_descriptions_are_limited_to_200_characters() {
        let mut document = PageDocument::default();
        let multibyte = "é".repeat(MAX_ALT);
        document
            .widgets
            .insert("card-9".to_owned(), image_widget(Some(&multibyte)));
        assert!(document.validate(true, None).is_ok());

        let too_long = "é".repeat(MAX_ALT + 1);
        document
            .widgets
            .insert("card-9".to_owned(), image_widget(Some(&too_long)));
        let errors = document
            .validate(true, None)
            .expect_err("descriptions longer than 200 characters are rejected");
        assert!(
            errors.iter().any(|error| error == "widgets.card-9.alt: too long"),
            "{errors:?}"
        );
    }

    fn music_widget(title: Option<&str>, artist: Option<&str>, cover: Option<&str>) -> Widget {
        Widget::Music {
            uri: "media:pages/1/track.mp3".to_owned(),
            title: title.map(str::to_owned),
            artist: artist.map(str::to_owned),
            cover: cover.map(str::to_owned),
        }
    }

    #[test]
    fn music_widgets_round_trip_with_camel_case_keys_and_omitted_optional_fields() {
        let bare = Widget::Music {
            uri: "media:pages/1/track.mp3".to_owned(),
            title: None,
            artist: None,
            cover: None,
        };
        let json = serde_json::to_string(&bare).expect("the widget serializes");
        assert!(json.contains("\"type\":\"music\""));
        assert!(json.contains("\"uri\":\"media:pages/1/track.mp3\""));
        assert!(!json.contains("\"title\""));
        assert!(!json.contains("\"artist\""));
        assert!(!json.contains("\"cover\""));
        let round_trip: Widget = serde_json::from_str(&json).expect("the widget deserializes");
        assert_eq!(round_trip, bare);

        let described = music_widget(Some("Night Drive"), Some("Nova"), Some("media:pages/1/cover.jpg"));
        let json = serde_json::to_string(&described).expect("the widget serializes");
        assert!(json.contains("\"title\":\"Night Drive\""));
        assert!(json.contains("\"artist\":\"Nova\""));
        assert!(json.contains("\"cover\":\"media:pages/1/cover.jpg\""));
        let round_trip: Widget = serde_json::from_str(&json).expect("the widget deserializes");
        assert_eq!(round_trip, described);

        let minimal: Widget = serde_json::from_str(r#"{"type":"music","uri":"media:pages/1/track.mp3"}"#)
            .expect("optional fields default to None");
        assert_eq!(minimal, bare);
    }

    #[test]
    fn music_widgets_are_free_and_accept_empty_uris() {
        let mut document = free_document();
        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Music {
                uri: String::new(),
                title: None,
                artist: None,
                cover: None,
            },
        );
        assert!(document.validate(false, None).is_ok());

        document.widgets.insert(
            "card-1".to_owned(),
            music_widget(Some("Night Drive"), Some("Nova"), Some("media:pages/1/cover.png")),
        );
        assert!(document.validate(false, None).is_ok());
    }

    #[test]
    fn music_widgets_reject_over_long_text_and_invalid_covers() {
        let mut document = free_document();
        let max_title = "é".repeat(MAX_NAME);
        document.widgets.insert(
            "card-1".to_owned(),
            music_widget(Some(&max_title), Some(&max_title), None),
        );
        assert!(document.validate(false, None).is_ok());

        let too_long = "é".repeat(MAX_NAME + 1);
        document
            .widgets
            .insert("card-1".to_owned(), music_widget(Some(&too_long), None, None));
        let errors = document.validate(false, None).expect_err("a long title is rejected");
        assert!(errors.iter().any(|error| error == "widgets.card-1.title: too long"));

        document
            .widgets
            .insert("card-1".to_owned(), music_widget(None, Some(&too_long), None));
        let errors = document.validate(false, None).expect_err("a long artist is rejected");
        assert!(errors.iter().any(|error| error == "widgets.card-1.artist: too long"));

        for cover in ["", "javascript:alert(1)", "media:../secret.jpg"] {
            document
                .widgets
                .insert("card-1".to_owned(), music_widget(None, None, Some(cover)));
            let errors = document
                .validate(false, None)
                .expect_err("an invalid cover is rejected");
            assert!(
                errors.iter().any(|error| error.starts_with("widgets.card-1.cover")),
                "{cover} must be rejected: {errors:?}"
            );
        }
    }

    #[test]
    fn music_text_fields_are_trimmed_and_blank_values_become_absent() {
        let mut document = free_document();
        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Music {
                uri: "media:pages/1/track.mp3".to_owned(),
                title: Some("  Night Drive  ".to_owned()),
                artist: Some("   ".to_owned()),
                cover: Some(" media:pages/1/cover.png ".to_owned()),
            },
        );
        document.normalize();

        let widget = document.widgets.get("card-1").expect("the music widget stays");
        assert_eq!(
            widget,
            &Widget::Music {
                uri: "media:pages/1/track.mp3".to_owned(),
                title: Some("Night Drive".to_owned()),
                artist: None,
                cover: Some("media:pages/1/cover.png".to_owned()),
            }
        );
        let serialized = serde_json::to_value(widget).expect("the widget serializes");
        assert!(serialized.get("artist").is_none());
        assert_eq!(serialized["title"], "Night Drive");
        assert_eq!(serialized["cover"], "media:pages/1/cover.png");
    }

    #[test]
    fn the_plan_fallback_leaves_music_widgets_untouched() {
        let mut document = free_document();
        let widget = music_widget(Some("Night Drive"), Some("Nova"), Some("media:pages/1/cover.png"));
        document.widgets.insert("card-1".to_owned(), widget.clone());

        let rendered = document.for_plan(false);
        assert_eq!(rendered.widgets.get("card-1"), Some(&widget));
    }

    fn playlist_track(index: usize) -> PlaylistTrack {
        PlaylistTrack {
            uri: format!("media:pages/1/track-{index}.mp3"),
            title: None,
            artist: None,
            cover: None,
        }
    }

    fn playlist_tracks(count: usize) -> Vec<PlaylistTrack> {
        (0..count).map(playlist_track).collect()
    }

    #[test]
    fn playlist_widgets_round_trip_with_camel_case_keys_and_omitted_optional_fields() {
        let bare = Widget::Playlist {
            tracks: vec![PlaylistTrack {
                uri: "media:pages/1/track.mp3".to_owned(),
                title: None,
                artist: None,
                cover: None,
            }],
        };
        let json = serde_json::to_string(&bare).expect("the widget serializes");
        assert!(json.contains("\"type\":\"playlist\""));
        assert!(json.contains("\"tracks\":[{"));
        assert!(json.contains("\"uri\":\"media:pages/1/track.mp3\""));
        assert!(!json.contains("\"title\""));
        assert!(!json.contains("\"artist\""));
        assert!(!json.contains("\"cover\""));
        let round_trip: Widget = serde_json::from_str(&json).expect("the widget deserializes");
        assert_eq!(round_trip, bare);

        let described = Widget::Playlist {
            tracks: vec![PlaylistTrack {
                uri: "media:pages/1/track.mp3".to_owned(),
                title: Some("Night Drive".to_owned()),
                artist: Some("Nova".to_owned()),
                cover: Some("media:pages/1/cover.jpg".to_owned()),
            }],
        };
        let json = serde_json::to_string(&described).expect("the widget serializes");
        assert!(json.contains("\"title\":\"Night Drive\""));
        assert!(json.contains("\"artist\":\"Nova\""));
        assert!(json.contains("\"cover\":\"media:pages/1/cover.jpg\""));
        let round_trip: Widget = serde_json::from_str(&json).expect("the widget deserializes");
        assert_eq!(round_trip, described);

        let minimal: Widget =
            serde_json::from_str(r#"{"type":"playlist","tracks":[{"uri":"media:pages/1/track.mp3"}]}"#)
                .expect("optional fields default to None");
        assert_eq!(minimal, bare);
    }

    #[test]
    fn playlist_widgets_accept_empty_tracks_and_cap_track_counts_by_plan() {
        let mut document = free_document();
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Playlist { tracks: Vec::new() });
        assert!(document.validate(false, None).is_ok());

        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: playlist_tracks(3),
            },
        );
        assert!(document.validate(false, None).is_ok());

        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: playlist_tracks(4),
            },
        );
        let errors = document
            .validate(false, None)
            .expect_err("free playlists allow 3 tracks");
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.tracks: free plan allows up to 3 tracks")
        );
        assert!(document.validate(true, None).is_ok());

        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: playlist_tracks(20),
            },
        );
        assert!(document.validate(true, None).is_ok());

        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: playlist_tracks(21),
            },
        );
        let errors = document
            .validate(true, None)
            .expect_err("playlists allow at most 20 tracks");
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.tracks: too many tracks")
        );

        let mut stored = playlist_tracks(20);
        stored[0].title = Some("Stored".to_owned());
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Playlist { tracks: stored.clone() });
        let previous = document.clone();
        assert!(document.validate(false, Some(&previous)).is_ok());

        stored[0].title = Some("Edited".to_owned());
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Playlist { tracks: stored });
        let errors = document
            .validate(false, Some(&previous))
            .expect_err("a modified oversized free playlist must be rejected");
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.tracks: free plan allows up to 3 tracks")
        );
    }

    #[test]
    fn playlist_widgets_reject_invalid_track_uris_and_over_long_text() {
        let mut document = free_document();
        let max_text = "é".repeat(MAX_NAME);
        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: vec![PlaylistTrack {
                    uri: "media:pages/1/track.mp3".to_owned(),
                    title: Some(max_text.clone()),
                    artist: Some(max_text.clone()),
                    cover: Some("media:pages/1/cover.png".to_owned()),
                }],
            },
        );
        assert!(document.validate(false, None).is_ok());

        let too_long = "é".repeat(MAX_NAME + 1);
        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: vec![PlaylistTrack {
                    uri: "media:pages/1/track.mp3".to_owned(),
                    title: Some(too_long.clone()),
                    artist: Some(too_long.clone()),
                    cover: None,
                }],
            },
        );
        let errors = document.validate(false, None).expect_err("long track text is rejected");
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.tracks.0.title: too long")
        );
        assert!(
            errors
                .iter()
                .any(|error| error == "widgets.card-1.tracks.0.artist: too long")
        );

        for uri in ["", "javascript:alert(1)", "media:../secret.mp3"] {
            document.widgets.insert(
                "card-1".to_owned(),
                Widget::Playlist {
                    tracks: vec![PlaylistTrack {
                        uri: uri.to_owned(),
                        title: None,
                        artist: None,
                        cover: None,
                    }],
                },
            );
            let errors = document
                .validate(false, None)
                .expect_err("an invalid track uri is rejected");
            assert!(
                errors
                    .iter()
                    .any(|error| error.starts_with("widgets.card-1.tracks.0.uri")),
                "{uri} must be rejected: {errors:?}"
            );
        }

        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: vec![PlaylistTrack {
                    uri: "media:pages/1/track.mp3".to_owned(),
                    title: None,
                    artist: None,
                    cover: Some("media:../secret.jpg".to_owned()),
                }],
            },
        );
        let errors = document
            .validate(false, None)
            .expect_err("an invalid cover is rejected");
        assert!(
            errors
                .iter()
                .any(|error| error.starts_with("widgets.card-1.tracks.0.cover"))
        );
    }

    #[test]
    fn playlist_text_fields_are_trimmed_and_blank_values_become_absent() {
        let mut document = free_document();
        document.widgets.insert(
            "card-1".to_owned(),
            Widget::Playlist {
                tracks: vec![PlaylistTrack {
                    uri: "media:pages/1/track.mp3".to_owned(),
                    title: Some("  Night Drive  ".to_owned()),
                    artist: Some("   ".to_owned()),
                    cover: Some(" media:pages/1/cover.png ".to_owned()),
                }],
            },
        );
        document.normalize();

        let widget = document.widgets.get("card-1").expect("the playlist widget stays");
        assert_eq!(
            widget,
            &Widget::Playlist {
                tracks: vec![PlaylistTrack {
                    uri: "media:pages/1/track.mp3".to_owned(),
                    title: Some("Night Drive".to_owned()),
                    artist: None,
                    cover: Some("media:pages/1/cover.png".to_owned()),
                }],
            }
        );
        let serialized = serde_json::to_value(widget).expect("the widget serializes");
        assert!(serialized["tracks"][0].get("artist").is_none());
        assert_eq!(serialized["tracks"][0]["title"], "Night Drive");
    }

    #[test]
    fn the_plan_fallback_truncates_playlists_and_leaves_music_widgets_untouched() {
        let mut document = free_document();
        let tracks = playlist_tracks(5);
        document
            .widgets
            .insert("card-1".to_owned(), Widget::Playlist { tracks: tracks.clone() });
        let music = music_widget(Some("Night Drive"), Some("Nova"), Some("media:pages/1/cover.png"));
        document.widgets.insert("card-2".to_owned(), music.clone());

        let rendered = document.for_plan(false);
        assert_eq!(
            rendered.widgets.get("card-1"),
            Some(&Widget::Playlist {
                tracks: tracks[..3].to_vec(),
            })
        );
        assert_eq!(rendered.widgets.get("card-2"), Some(&music));
        assert_eq!(document.widgets.get("card-1"), Some(&Widget::Playlist { tracks }));
        assert_eq!(document.for_plan(true), document);
    }
}
