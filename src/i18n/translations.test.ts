import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  getTranslations,
  normalizeLanguage,
  type AppLanguage,
} from './translations';

test('TRANSLATIONS contains en, fr, de, and ar with identical non-empty keys', () => {
  const baseKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.ok(baseKeys.length >= 90);

  for (const lang of ['en', 'fr', 'de', 'ar'] as AppLanguage[]) {
    const dict = TRANSLATIONS[lang];
    const keys = Object.keys(dict).sort();
    assert.deepEqual(keys, baseKeys, `Key parity mismatch for language: ${lang}`);
    for (const k of keys) {
      const val = dict[k as keyof typeof dict];
      assert.equal(typeof val, 'string');
      assert.ok(val.trim().length > 0, `Empty translation value for ${lang}.${k}`);
    }
  }
});

test('French, German, and Arabic translations differ meaningfully from English UI labels', () => {
  assert.notEqual(TRANSLATIONS.fr.homeTitle, TRANSLATIONS.en.homeTitle);
  assert.notEqual(TRANSLATIONS.de.homeTitle, TRANSLATIONS.en.homeTitle);
  assert.notEqual(TRANSLATIONS.ar.homeTitle, TRANSLATIONS.en.homeTitle);
  assert.notEqual(TRANSLATIONS.fr.ambientMusic, TRANSLATIONS.en.ambientMusic);
  assert.notEqual(TRANSLATIONS.de.ambientMusic, TRANSLATIONS.en.ambientMusic);
  assert.notEqual(TRANSLATIONS.ar.ambientMusic, TRANSLATIONS.en.ambientMusic);
  assert.equal(SUPPORTED_LANGUAGES.map((l) => l.shortLabel).join(','), 'EN,FR,DE,AR');
});

test('normalizeLanguage & getTranslations fall back safely to English', () => {
  assert.equal(normalizeLanguage('fr'), 'fr');
  assert.equal(normalizeLanguage('de'), 'de');
  assert.equal(normalizeLanguage('ar'), 'ar');
  assert.equal(normalizeLanguage('es'), 'en');
  assert.equal(normalizeLanguage(null), 'en');
  assert.equal(getTranslations('de').goLiveBtn, 'Go Live');
  assert.equal(getTranslations('fr').goLiveBtn, 'Lancer Live');
  assert.equal(getTranslations('ar').goLiveBtn, 'تشغيل حي');
});
