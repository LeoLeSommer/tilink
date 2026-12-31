use laravel::prelude::*;

pub const RESERVED_SLUGS: &[&str] = &[
    "admin",
    "api",
    "assets",
    "build",
    "contact",
    "faviconico",
    "faviconpng",
    "faq",
    "login",
    "media",
    "premium",
    "register",
    "report",
    "robotstxt",
    "sitemapxml",
    "storage",
    "up",
    "_inertia",
];

pub fn normalize(raw: &str) -> Option<String> {
    let ascii = raw.ascii();
    let slug = ascii.slug();

    if slug.is_empty() || slug.chars().count() > 64 {
        return None;
    }

    if !slug
        .chars()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
    {
        return None;
    }

    if slug.starts_with('-') || slug.ends_with('-') || slug.contains("--") {
        return None;
    }

    if RESERVED_SLUGS.contains(&slug.as_str()) {
        return None;
    }

    Some(slug)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_titles() {
        assert_eq!(normalize("My First Page"), Some("my-first-page".to_owned()));
    }

    #[test]
    fn strips_accents() {
        assert_eq!(normalize("Café"), Some("cafe".to_owned()));
    }

    #[test]
    fn rejects_reserved_slugs() {
        assert_eq!(normalize("api"), None);
        assert_eq!(normalize("premium"), None);
        assert_eq!(normalize("storage"), None);
        assert_eq!(normalize("contact"), None);
        assert_eq!(normalize("faq"), None);
        assert_eq!(normalize("report"), None);
    }

    #[test]
    fn rejects_reserved_help_slugs_after_normalisation() {
        assert_eq!(normalize("Contact"), None);
        assert_eq!(normalize("FAQ"), None);
        assert_eq!(normalize("  Faq  "), None);
        assert_eq!(normalize("faqs"), Some("faqs".to_owned()));
        assert_eq!(normalize("contact-us"), Some("contact-us".to_owned()));
    }

    #[test]
    fn rejects_invalid_slugs() {
        assert_eq!(normalize("--"), None);
        assert_eq!(normalize(&"a".repeat(65)), None);
    }

    #[test]
    fn rejects_slugified_seo_paths() {
        assert_eq!(normalize("robotstxt"), None);
        assert_eq!(normalize("sitemapxml"), None);
        assert_eq!(normalize("faviconico"), None);
        assert_eq!(normalize("faviconpng"), None);
    }
}
