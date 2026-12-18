import en from '../locales/en.json' with { type: 'json' };
import zhCN from '../locales/zh-CN.json' with { type: 'json' };
import ja from '../locales/ja.json' with { type: 'json' };
import { translator } from '../shared/translate.mjs';

// UI language (spec §4.3): the `language` setting, where "system" follows
// the app locale (Windows display language, or Electron's --lang).
// The setting also offers the other languages Codie speaks (GET ai-language):
// chosen, Codie speaks it and the UI is English, Chinese for zh-TW, Japanese for ja.

export const LANGUAGES = Object.freeze(['system', 'en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'fr', 'de', 'es', 'it', 'pt']);
export const MESSAGES = Object.freeze({ en, 'zh-CN': zhCN, ja });

// Chinese variants use Simplified Chinese; Japanese variants use Japanese.
export function resolveLocale(language, appLocale) {
  const tag = language === 'system' ? appLocale : language;
  if (/^ja\b/i.test(tag)) return 'ja';
  return /^zh\b/i.test(tag) ? 'zh-CN' : 'en';
}

export const translatorFor = locale => translator(MESSAGES[locale]);
