import enDictionary from './dictionaries/en.json';

export type TranslationDictionary = typeof enDictionary;

/**
 * Access nested dictionary value by dot path (e.g. 'admin.teams.moveMember')
 */
export function getNestedValue(
  obj: Record<string, unknown>,
  path: string
): string | undefined {
  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }

  return typeof current === 'string' ? current : undefined;
}

/**
 * Key-based translation function with parameter interpolation
 * Example: t('team.memberCount', { count: 3, max: 5 }) -> "3 / 5 members"
 */
export function t(
  key: string,
  params?: Record<string, string | number>,
  dictionary: Record<string, unknown> = enDictionary
): string {
  const template = getNestedValue(dictionary, key);
  if (!template) {
    return key;
  }

  if (!params) {
    return template;
  }

  return template.replace(/{(\w+)}/g, (_, paramKey) => {
    return paramKey in params ? String(params[paramKey]) : `{${paramKey}}`;
  });
}

export { enDictionary };
