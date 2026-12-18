import assert from 'node:assert/strict';
import test from 'node:test';
import { LANGUAGES, MESSAGES, resolveLocale, translatorFor } from '../src/main/i18n.mjs';
import { translator } from '../src/shared/translate.mjs';

test('"system" follows the app locale: Chinese and Japanese variants resolve, others use English', () => {
  assert.equal(resolveLocale('system', 'zh-CN'), 'zh-CN');
  assert.equal(resolveLocale('system', 'zh-TW'), 'zh-CN');
  assert.equal(resolveLocale('system', 'zh'), 'zh-CN');
  assert.equal(resolveLocale('system', 'en-US'), 'en');
  assert.equal(resolveLocale('system', 'ja'), 'ja');
  assert.equal(resolveLocale('system', 'ja-JP'), 'ja');
  assert.equal(resolveLocale('system', 'JA-jp'), 'ja');
  assert.equal(resolveLocale('system', 'fr-FR'), 'en');
  assert.equal(resolveLocale('system', ''), 'en');
});

test('a chosen language wins over the app locale', () => {
  assert.equal(resolveLocale('en', 'zh-CN'), 'en');
  assert.equal(resolveLocale('zh-CN', 'en-US'), 'zh-CN');
  assert.equal(resolveLocale('ja', 'en-US'), 'ja');
  assert.equal(resolveLocale('en', 'ja-JP'), 'en');
  // Languages Codie speaks without a message table: English UI, Chinese for zh-TW.
  assert.equal(resolveLocale('it', 'zh-CN'), 'en');
  assert.equal(resolveLocale('zh-TW', 'en-US'), 'zh-CN');
});

test('every UI locale has a message table', () => {
  assert.deepEqual(LANGUAGES, ['system', 'en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'fr', 'de', 'es', 'it', 'pt']);
  assert.deepEqual(Object.keys(MESSAGES).sort(), ['en', 'ja', 'zh-CN']);
});

test('all three languages have the same keys and placeholders', () => {
  const placeholders = s => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const locale of ['zh-CN', 'ja']) {
    assert.deepEqual(Object.keys(MESSAGES[locale]).sort(), Object.keys(MESSAGES.en).sort());
    for (const key of Object.keys(MESSAGES.en)) {
      assert.deepEqual(placeholders(MESSAGES[locale][key]), placeholders(MESSAGES.en[key]), `${locale} ${key}`);
    }
  }
});

test('the translator fills placeholders and falls back to the key', () => {
  const t = translator({ hello: 'Hello {name}, {name}!' });
  assert.equal(t('hello', { name: 'Codie' }), 'Hello Codie, Codie!');
  assert.equal(t('hello'), 'Hello {name}, {name}!');
  assert.equal(t('missing'), 'missing');
});

test('translatorFor picks the table for the locale', () => {
  assert.equal(translatorFor('en')('save.done'), 'Saved.');
  assert.equal(translatorFor('zh-CN')('save.done'), '已保存。');
  assert.equal(translatorFor('ja')('save.done'), '保存しました。');
});
