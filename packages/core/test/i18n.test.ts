import { describe, it, expect } from 'vitest';
import { t, getNestedValue } from '../src/i18n';

describe('Internationalization (i18n) Engine', () => {
  it('resolves top-level and nested translation keys correctly', () => {
    expect(t('common.loading')).toBe('Loading...');
    expect(t('common.save')).toBe('Save');
    expect(t('nav.home')).toBe('Home');
    expect(t('team.leader')).toBe('Leader');
    expect(t('admin.teams.moveMember')).toBe('Move Member');
  });

  it('interpolates dynamic parameters into translation templates', () => {
    const interpolated = t('team.memberCount', { count: 3, max: 5 });
    expect(interpolated).toBe('3 / 5 members');
  });

  it('falls back cleanly to the key itself when key is missing', () => {
    const missingKey = 'nonexistent.section.key';
    expect(t(missingKey)).toBe(missingKey);
  });

  it('getNestedValue returns undefined for invalid key paths', () => {
    const dict = { a: { b: 'hello' } };
    expect(getNestedValue(dict, 'a.b')).toBe('hello');
    expect(getNestedValue(dict, 'a.c')).toBeUndefined();
    expect(getNestedValue(dict, 'x.y.z')).toBeUndefined();
  });
});
