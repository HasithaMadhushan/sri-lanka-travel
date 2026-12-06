export const guideTranslationLanguages = ["de", "fr"] as const;
export type GuideTranslationLanguage = (typeof guideTranslationLanguages)[number];
export type GuideLanguage = "en" | GuideTranslationLanguage;

export const guideLanguageNames: Record<GuideLanguage, string> = {
  en: "English", de: "Deutsch", fr: "Français",
};

export function isGuideTranslationLanguage(language: string): language is GuideTranslationLanguage {
  return guideTranslationLanguages.some((supported) => supported === language);
}

export function guidePath(slug: string, language: GuideLanguage = "en") {
  return language === "en" ? `/guides/${slug}` : `/guides/${slug}/${language}`;
}
