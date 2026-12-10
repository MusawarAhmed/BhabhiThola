'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  ThemeId,
  CasinoTheme,
  AnimationSettings,
  SiteEvent,
  CardDesignSettings,
  SiteLanguage,
  CASINO_THEMES,
  DEFAULT_ANIMATION_SETTINGS,
  DEFAULT_SITE_EVENT,
  DEFAULT_CARD_DESIGN,
  DEFAULT_SITE_LANGUAGE,
} from './types';
import { TRANSLATIONS, Translations } from '../i18n';

export type FanDensity = 'balanced' | 'wide';

const STORAGE_KEYS = {
  HOUSE_THEME: 'bhabhi_house_theme',
  HOUSE_CARD: 'bhabhi_house_card_design',
  HOUSE_LANG: 'bhabhi_house_language',
  HOUSE_ANIM: 'bhabhi_site_animations',
  HOUSE_EVENT: 'bhabhi_site_event',
  USER_THEME: 'bhabhi_user_theme_override',
  USER_CARD: 'bhabhi_user_card_override',
  USER_LANG: 'bhabhi_user_lang_override',
  USER_FAN_DENSITY: 'bhabhi_user_fan_density',
  USER_SOUND_PACK: 'bhabhi_user_sound_pack',
} as const;

interface ThemeContextType {
  themeId: ThemeId;
  theme: CasinoTheme;
  animationSettings: AnimationSettings;
  activeEvent: SiteEvent | null;
  cardDesign: CardDesignSettings;
  language: SiteLanguage;
  t: Translations;
  fanDensity: FanDensity;
  hasPersonalOverride: boolean;
  setThemeId: (id: ThemeId) => void;
  setAnimationSettings: (settings: AnimationSettings) => void;
  setPlayerSoundPack: (pack: AnimationSettings['soundPack']) => void;
  setFanDensity: (density: FanDensity) => void;
  setActiveEvent: (event: SiteEvent | null) => void;
  setCardDesign: (design: CardDesignSettings) => void;
  setLanguage: (lang: SiteLanguage) => void;
  resetToHouseStyle: () => void;
  refreshSettings: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType>({
  themeId: 'emerald',
  theme: CASINO_THEMES.emerald,
  animationSettings: DEFAULT_ANIMATION_SETTINGS,
  activeEvent: DEFAULT_SITE_EVENT,
  cardDesign: DEFAULT_CARD_DESIGN,
  language: DEFAULT_SITE_LANGUAGE,
  t: TRANSLATIONS.en,
  fanDensity: 'balanced',
  hasPersonalOverride: false,
  setThemeId: () => {},
  setAnimationSettings: () => {},
  setPlayerSoundPack: () => {},
  setFanDensity: () => {},
  setActiveEvent: () => {},
  setCardDesign: () => {},
  setLanguage: () => {},
  resetToHouseStyle: () => {},
  refreshSettings: async () => {},
});

function mergeCardDesign(raw: Partial<CardDesignSettings> | null | undefined): CardDesignSettings {
  return {
    ...DEFAULT_CARD_DESIGN,
    ...(raw || {}),
  };
}

function mergeAnimSettings(raw: Partial<AnimationSettings> | null | undefined): AnimationSettings {
  return {
    ...DEFAULT_ANIMATION_SETTINGS,
    ...(raw || {}),
  };
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeId, setThemeIdState] = useState<ThemeId>('emerald');
  const [animationSettings, setAnimationSettingsState] = useState<AnimationSettings>(DEFAULT_ANIMATION_SETTINGS);
  const [activeEvent, setActiveEventState] = useState<SiteEvent | null>(DEFAULT_SITE_EVENT);
  const [cardDesign, setCardDesignState] = useState<CardDesignSettings>(DEFAULT_CARD_DESIGN);
  const [language, setLanguageState] = useState<SiteLanguage>(DEFAULT_SITE_LANGUAGE);
  const [fanDensity, setFanDensityState] = useState<FanDensity>('balanced');
  const [hasPersonalOverride, setHasPersonalOverride] = useState(false);

  const houseDefaultsRef = useRef<{
    themeId: ThemeId;
    cardDesign: CardDesignSettings;
    language: SiteLanguage;
    animationSettings: AnimationSettings;
  }>({
    themeId: 'emerald',
    cardDesign: DEFAULT_CARD_DESIGN,
    language: DEFAULT_SITE_LANGUAGE,
    animationSettings: DEFAULT_ANIMATION_SETTINGS,
  });

  const recomputeOverrideFlag = useCallback(() => {
    try {
      const hasOverride = Boolean(
        localStorage.getItem(STORAGE_KEYS.USER_THEME) ||
          localStorage.getItem(STORAGE_KEYS.USER_CARD) ||
          localStorage.getItem(STORAGE_KEYS.USER_LANG) ||
          localStorage.getItem(STORAGE_KEYS.USER_FAN_DENSITY) ||
          localStorage.getItem(STORAGE_KEYS.USER_SOUND_PACK)
      );
      setHasPersonalOverride(hasOverride);
    } catch {
      setHasPersonalOverride(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    // In admin studio, do not poll to prevent overwriting active draft selections
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return;
    }

    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      if (!data.success) return;

      const userThemeOverride = localStorage.getItem(STORAGE_KEYS.USER_THEME) as ThemeId | null;
      const userCardOverrideRaw = localStorage.getItem(STORAGE_KEYS.USER_CARD);
      const userLangOverride = localStorage.getItem(STORAGE_KEYS.USER_LANG) as SiteLanguage | null;
      const userSoundOverride = localStorage.getItem(STORAGE_KEYS.USER_SOUND_PACK) as AnimationSettings['soundPack'] | null;

      if (data.themeId && CASINO_THEMES[data.themeId as ThemeId]) {
        houseDefaultsRef.current.themeId = data.themeId as ThemeId;
        localStorage.setItem(STORAGE_KEYS.HOUSE_THEME, data.themeId);
        if (!userThemeOverride || !CASINO_THEMES[userThemeOverride]) {
          setThemeIdState((prev) => (prev !== data.themeId ? (data.themeId as ThemeId) : prev));
        }
      }

      if (data.cardDesign) {
        const merged = mergeCardDesign(data.cardDesign);
        houseDefaultsRef.current.cardDesign = merged;
        const serialized = JSON.stringify(merged);
        localStorage.setItem(STORAGE_KEYS.HOUSE_CARD, serialized);
        if (!userCardOverrideRaw) {
          setCardDesignState((prev) => (JSON.stringify(prev) !== serialized ? merged : prev));
        }
      }

      if (data.language && TRANSLATIONS[data.language as SiteLanguage]) {
        houseDefaultsRef.current.language = data.language as SiteLanguage;
        localStorage.setItem(STORAGE_KEYS.HOUSE_LANG, data.language);
        if (!userLangOverride || !TRANSLATIONS[userLangOverride]) {
          setLanguageState((prev) => (prev !== data.language ? (data.language as SiteLanguage) : prev));
        }
      }

      if (data.animationSettings) {
        const mergedHouseAnim = mergeAnimSettings(data.animationSettings);
        houseDefaultsRef.current.animationSettings = mergedHouseAnim;
        localStorage.setItem(STORAGE_KEYS.HOUSE_ANIM, JSON.stringify(mergedHouseAnim));

        const effectiveAnim = userSoundOverride
          ? { ...mergedHouseAnim, soundPack: userSoundOverride }
          : mergedHouseAnim;
        const serialized = JSON.stringify(effectiveAnim);
        setAnimationSettingsState((prev) => (JSON.stringify(prev) !== serialized ? effectiveAnim : prev));
      }

      if (data.activeEvent !== undefined) {
        const serialized = JSON.stringify(data.activeEvent);
        setActiveEventState((prev) => (JSON.stringify(prev) !== serialized ? data.activeEvent : prev));
        if (data.activeEvent) {
          localStorage.setItem(STORAGE_KEYS.HOUSE_EVENT, serialized);
        } else {
          localStorage.removeItem(STORAGE_KEYS.HOUSE_EVENT);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const userTheme = localStorage.getItem(STORAGE_KEYS.USER_THEME) as ThemeId | null;
      const houseTheme = localStorage.getItem(STORAGE_KEYS.HOUSE_THEME) as ThemeId | null;
      if (userTheme && CASINO_THEMES[userTheme]) {
        setThemeIdState(userTheme);
      } else if (houseTheme && CASINO_THEMES[houseTheme]) {
        setThemeIdState(houseTheme);
        houseDefaultsRef.current.themeId = houseTheme;
      }

      const userCard = localStorage.getItem(STORAGE_KEYS.USER_CARD);
      const houseCard = localStorage.getItem(STORAGE_KEYS.HOUSE_CARD);
      if (userCard) {
        setCardDesignState(mergeCardDesign(JSON.parse(userCard)));
      } else if (houseCard) {
        const parsed = mergeCardDesign(JSON.parse(houseCard));
        setCardDesignState(parsed);
        houseDefaultsRef.current.cardDesign = parsed;
      }

      const userLang = localStorage.getItem(STORAGE_KEYS.USER_LANG) as SiteLanguage | null;
      const houseLang = localStorage.getItem(STORAGE_KEYS.HOUSE_LANG) as SiteLanguage | null;
      if (userLang && TRANSLATIONS[userLang]) {
        setLanguageState(userLang);
      } else if (houseLang && TRANSLATIONS[houseLang]) {
        setLanguageState(houseLang);
        houseDefaultsRef.current.language = houseLang;
      }

      const savedAnim = localStorage.getItem(STORAGE_KEYS.HOUSE_ANIM);
      const savedUserSound = localStorage.getItem(STORAGE_KEYS.USER_SOUND_PACK) as AnimationSettings['soundPack'] | null;
      if (savedAnim) {
        const parsedAnim = mergeAnimSettings(JSON.parse(savedAnim));
        houseDefaultsRef.current.animationSettings = parsedAnim;
        setAnimationSettingsState(savedUserSound ? { ...parsedAnim, soundPack: savedUserSound } : parsedAnim);
      } else if (savedUserSound) {
        setAnimationSettingsState({ ...DEFAULT_ANIMATION_SETTINGS, soundPack: savedUserSound });
      }

      const savedDensity = localStorage.getItem(STORAGE_KEYS.USER_FAN_DENSITY) as FanDensity | null;
      if (savedDensity === 'balanced' || savedDensity === 'wide') {
        setFanDensityState(savedDensity);
      }

      const savedEvent = localStorage.getItem(STORAGE_KEYS.HOUSE_EVENT);
      if (savedEvent) {
        setActiveEventState(JSON.parse(savedEvent));
      }

      recomputeOverrideFlag();
    } catch {}

    refreshSettings();
    const pollInterval = setInterval(() => {
      refreshSettings();
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [refreshSettings, recomputeOverrideFlag]);

  const setThemeId = (id: ThemeId) => {
    setThemeIdState(id);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      localStorage.setItem(STORAGE_KEYS.USER_THEME, id);
      recomputeOverrideFlag();
    } else {
      localStorage.setItem(STORAGE_KEYS.HOUSE_THEME, id);
    }
  };

  const setAnimationSettings = (settings: AnimationSettings) => {
    const merged = mergeAnimSettings(settings);
    setAnimationSettingsState(merged);
    localStorage.setItem(STORAGE_KEYS.HOUSE_ANIM, JSON.stringify(merged));
  };

  const setPlayerSoundPack = (pack: AnimationSettings['soundPack']) => {
    setAnimationSettingsState((prev) => ({ ...prev, soundPack: pack }));
    try {
      localStorage.setItem(STORAGE_KEYS.USER_SOUND_PACK, pack);
      recomputeOverrideFlag();
    } catch {}
  };

  const setFanDensity = (density: FanDensity) => {
    setFanDensityState(density);
    try {
      localStorage.setItem(STORAGE_KEYS.USER_FAN_DENSITY, density);
      recomputeOverrideFlag();
    } catch {}
  };

  const setActiveEvent = (event: SiteEvent | null) => {
    setActiveEventState(event);
    if (event) {
      localStorage.setItem(STORAGE_KEYS.HOUSE_EVENT, JSON.stringify(event));
    } else {
      localStorage.removeItem(STORAGE_KEYS.HOUSE_EVENT);
    }
  };

  const setCardDesign = (design: CardDesignSettings) => {
    const merged = mergeCardDesign(design);
    setCardDesignState(merged);
    const serialized = JSON.stringify(merged);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      localStorage.setItem(STORAGE_KEYS.USER_CARD, serialized);
      recomputeOverrideFlag();
    } else {
      localStorage.setItem(STORAGE_KEYS.HOUSE_CARD, serialized);
    }
  };

  const setLanguage = (lang: SiteLanguage) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      localStorage.setItem(STORAGE_KEYS.USER_LANG, lang);
      recomputeOverrideFlag();
    } else {
      localStorage.setItem(STORAGE_KEYS.HOUSE_LANG, lang);
    }
  };

  const resetToHouseStyle = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_THEME);
      localStorage.removeItem(STORAGE_KEYS.USER_CARD);
      localStorage.removeItem(STORAGE_KEYS.USER_LANG);
      localStorage.removeItem(STORAGE_KEYS.USER_FAN_DENSITY);
      localStorage.removeItem(STORAGE_KEYS.USER_SOUND_PACK);
    } catch {}
    setThemeIdState(houseDefaultsRef.current.themeId);
    setCardDesignState(houseDefaultsRef.current.cardDesign);
    setLanguageState(houseDefaultsRef.current.language);
    setAnimationSettingsState(houseDefaultsRef.current.animationSettings);
    setFanDensityState('balanced');
    setHasPersonalOverride(false);
    refreshSettings();
  };

  const theme = CASINO_THEMES[themeId] || CASINO_THEMES.emerald;
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        theme,
        animationSettings,
        activeEvent,
        cardDesign,
        language,
        t,
        fanDensity,
        hasPersonalOverride,
        setThemeId,
        setAnimationSettings,
        setPlayerSoundPack,
        setFanDensity,
        setActiveEvent,
        setCardDesign,
        setLanguage,
        resetToHouseStyle,
        refreshSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
