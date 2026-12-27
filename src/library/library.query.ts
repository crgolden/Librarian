import type { Params } from '@angular/router';
import { LIBRARY_HIDDEN_FILTERS, LibrarySortField, LIBRARY_SORT_FIELDS, SORT_DIRECTIONS } from '../curator/curator.models';
import { trimmedOrNull } from '../shared/control-value';

export const LIBRARY_PAGE_SIZE = 20;
export const LIBRARY_PAGE_SIZE_CEILING = 100;
export const LIBRARY_PAGE_SIZE_KEY = 'library';
export const LIBRARY_QUERY_PARAMS = {
  q: 'q',
  genre: 'genre',
  sort: 'sort',
  sortDir: 'sortDir',
  hidden: 'hidden',
  page: 'page',
  pageSize: 'pageSize',
} as const;

export const SORTABLE_LIBRARY_FIELDS: ReadonlySet<string> = new Set<LibrarySortField>(Object.values(LIBRARY_SORT_FIELDS));

function text(params: Params, key: string): string | null {
  const value: unknown = params[key];
  return typeof value === 'string' ? trimmedOrNull(value) : null;
}

export function librarySearchFrom(params: Params): string | null {
  return text(params, LIBRARY_QUERY_PARAMS.q);
}

export function libraryGenreFrom(params: Params): string | null {
  return text(params, LIBRARY_QUERY_PARAMS.genre);
}

export function librarySortFrom(params: Params): LibrarySortField {
  const requested = text(params, LIBRARY_QUERY_PARAMS.sort);
  return requested !== null && SORTABLE_LIBRARY_FIELDS.has(requested)
    ? (requested as LibrarySortField)
    : LIBRARY_SORT_FIELDS.title;
}

export function librarySortDescFrom(params: Params): boolean {
  return params[LIBRARY_QUERY_PARAMS.sortDir] === SORT_DIRECTIONS.desc;
}

export function libraryShowsHiddenFrom(params: Params): boolean {
  return params[LIBRARY_QUERY_PARAMS.hidden] === LIBRARY_HIDDEN_FILTERS.only;
}

export function libraryPageSizeFrom(params: Params, fallback: number): number {
  const requested = Number(params[LIBRARY_QUERY_PARAMS.pageSize]);
  if (!Number.isInteger(requested) || requested < 1) {
    return fallback;
  }
  return Math.min(requested, LIBRARY_PAGE_SIZE_CEILING);
}

export function libraryPageFrom(params: Params): number {
  const requested = Number(params[LIBRARY_QUERY_PARAMS.page]);
  return Number.isInteger(requested) && requested > 0 ? requested : 1;
}

export function libraryQueryKey(params: Params, fallbackPageSize: number): string {
  return JSON.stringify([
    librarySearchFrom(params),
    libraryGenreFrom(params),
    librarySortFrom(params),
    librarySortDescFrom(params),
    libraryShowsHiddenFrom(params),
    libraryPageFrom(params),
    libraryPageSizeFrom(params, fallbackPageSize),
  ]);
}
