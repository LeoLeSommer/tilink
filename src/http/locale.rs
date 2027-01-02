use std::sync::OnceLock;

use laravel::prelude::*;
use serde_json::Value;

pub fn from_request(request: &Request) -> &'static str {
    let header = request.header("accept-language").unwrap_or("en");

    for language in header.split(',') {
        let code = language
            .split(';')
            .next()
            .unwrap_or_default()
            .trim()
            .to_ascii_lowercase();

        if code.starts_with("fr") {
            return "fr";
        }

        if code.starts_with("en") {
            return "en";
        }
    }

    "en"
}

fn catalog(locale: &str) -> &'static Value {
    static ENGLISH: OnceLock<Value> = OnceLock::new();
    static FRENCH: OnceLock<Value> = OnceLock::new();

    match locale {
        "fr" => FRENCH.get_or_init(|| parse_catalog(include_str!("../../resources/js/i18n/locales/fr.json"))),
        _ => ENGLISH.get_or_init(|| parse_catalog(include_str!("../../resources/js/i18n/locales/en.json"))),
    }
}

fn parse_catalog(source: &str) -> Value {
    serde_json::from_str(source).expect("the locale catalog must be valid JSON")
}

fn lookup<'a>(catalog: &'a Value, key: &str) -> Option<&'a str> {
    key.split('.')
        .try_fold(catalog, |value, segment| value.get(segment))
        .and_then(Value::as_str)
}

pub fn translate(locale: &str, key: &'static str) -> &'static str {
    lookup(catalog(locale), key)
        .or_else(|| lookup(catalog("en"), key))
        .unwrap_or(key)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn translates_handler_keys_in_both_locales() {
        assert_eq!(translate("en", "login.title"), "Sign in");
        assert_eq!(translate("fr", "login.title"), "Connectez-vous");
        assert_eq!(translate("en", "slug.description"), "Choose your page link");
        assert_eq!(translate("fr", "slug.description"), "Choisissez le lien de votre page");
        assert_eq!(translate("en", "premium.title"), "Premium");
        assert_eq!(translate("fr", "premium.title"), "Premium");
        assert_eq!(
            translate("en", "meta.defaultDescription"),
            "A personalized grid of widgets."
        );
        assert_eq!(
            translate("fr", "meta.defaultDescription"),
            "Une grille personnalisée de widgets."
        );
        assert_eq!(translate("en", "meta.landingTitle"), "Tilink — Everything in one link.");
        assert_eq!(
            translate("fr", "meta.landingTitle"),
            "Tilink — Tout tient dans un lien."
        );
        assert_eq!(
            translate("en", "meta.landingDescription"),
            "Your profile, links, images, music. A grid to compose, a theme to choose, one link to share."
        );
        assert_eq!(
            translate("fr", "meta.landingDescription"),
            "Ton profil, tes liens, tes images, ta musique. Une grille à composer, un thème à choisir, un seul lien à partager."
        );
    }

    #[test]
    fn unknown_locale_falls_back_to_english() {
        assert_eq!(translate("de", "login.title"), "Sign in");
        assert_eq!(
            translate("", "meta.defaultDescription"),
            "A personalized grid of widgets."
        );
    }

    #[test]
    fn missing_key_falls_back_without_panicking() {
        assert_eq!(translate("fr", "missing.key"), "missing.key");
        assert_eq!(translate("fr", "login"), "login");
        assert_eq!(translate("en", ""), "");
    }
}
