import type { Params } from '@angular/router';
import { CollectionItemSortField, COLLECTION_ITEM_SORT_FIELDS, SortDirection, SORT_DIRECTIONS } from '../curator/curator.models';
import { trimmedOrNull } from '../shared/control-value';

export const ITEMS_PAGE_SIZE = 50;

const SORT_FIELDS: ReadonlySet<string> = new Set<CollectionItemSortField>([
  COLLECTION_ITEM_SORT_FIELDS.rank,
  COLLECTION_ITEM_SORT_FIELDS.title,
  COLLECTION_ITEM_SORT_FIELDS.ocScore,
  COLLECTION_ITEM_SORT_FIELDS.psnRating,
]);

export function itemsSearchFrom(params: Params): string | null {
  const value: unknown = params['itemQ'];
  return typeof value === 'string' ? trimmedOrNull(value) : null;
}

export function itemsSortFrom(params: Params): CollectionItemSortField {
  const value: unknown = params['itemSort'];
  return typeof value === 'string' && SORT_FIELDS.has(value)
    ? (value as CollectionItemSortField)
    : COLLECTION_ITEM_SORT_FIELDS.rank;
}

export function itemsSortDirFrom(params: Params): SortDirection {
  return params['itemSortDir'] === SORT_DIRECTIONS.desc ? SORT_DIRECTIONS.desc : SORT_DIRECTIONS.asc;
}

export function itemsPageFrom(params: Params): number {
  const requested = Number(params['itemPage']);
  return Number.isInteger(requested) && requested > 0 ? requested : 1;
}

export function itemsOffsetFrom(params: Params): number {
  return (itemsPageFrom(params) - 1) * ITEMS_PAGE_SIZE;
}

export function itemsQueryKey(params: Params): string {
  return JSON.stringify([
    itemsSearchFrom(params),
    itemsSortFrom(params),
    itemsSortDirFrom(params),
    itemsPageFrom(params),
  ]);
}
