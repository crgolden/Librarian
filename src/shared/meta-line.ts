import { trimmedOrNull } from './control-value';

export const META_SEPARATOR = ' · ';

export function metaLineOf(...parts: (string | null)[]): string | null {
  const shown = parts.map((part) => trimmedOrNull(part)).filter((part) => part !== null);
  return shown.length > 0 ? shown.join(META_SEPARATOR) : null;
}
