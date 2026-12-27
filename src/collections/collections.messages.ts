export const CONSOLE_REQUIRED_ERROR = 'A console is required for a capacity-fill collection.';

export const SAVED_COLLECTIONS_LOAD_ERROR = 'Unable to load your saved collections.';

export const USER_COLLECTIONS_LOAD_ERROR = "Unable to load this user's collections.";

export const COLLECTION_DETAIL_LOAD_ERROR = 'Unable to load this collection.';

export const COLLECTION_NAME_REQUIRED_ERROR = 'Enter a name for this collection.';

export const CAPACITY_FILL_LABEL = 'Capacity fill';

export const FILTER_LIST_LABEL = 'Filter list';

export const COLLECTIONS_FORBIDDEN_MESSAGE =
  'This user keeps their collections private. Only they can change that, in their own profile settings — following them does not grant access.';

export const COLLECTION_TITLES_LOAD_ERROR = 'Unable to load this collection’s titles.';

export const FOLLOW_STATE_UPDATE_ERROR = 'Unable to update follow state.';

export const FOLLOWED_COLLECTIONS_LOAD_ERROR = 'Unable to load the collections you follow.';

export const COLLECTION_UNFOLLOW_ERROR = 'Unable to unfollow that collection.';

export const COLLECTION_PREVIEW_ERROR = 'Unable to generate a preview for this spec.';

export const COLLECTION_SAVE_ERROR = 'Unable to save this collection.';

export const COLLECTION_UPDATE_ERROR = 'Unable to update this collection.';

export const COLLECTION_TITLE_REMOVE_ERROR = 'Unable to remove that title.';

export const VISIBILITY_UPDATE_ERROR = 'Unable to update visibility.';

export const LINK_COPY_ERROR = 'Unable to copy the link — copy it manually.';

export const COLLECTION_DELETE_ERROR = 'Unable to delete this collection.';

export const COLLECTION_RUN_ERROR = 'Unable to run this collection.';

export const PROPOSAL_ADOPT_ERROR = 'Unable to adopt this proposal.';

export const INSTALL_STATE_UPDATE_ERROR = 'Unable to update install state.';

export const MEASURED_SIZES_LOAD_ERROR = 'Unable to load measured sizes for this game.';

export const MEASURED_SIZE_REQUIRED_ERROR = 'Enter a size in GB greater than 0.';

export const MEASURED_SIZE_SAVE_ERROR = 'Unable to save this measured size.';

export const ITEM_SORT_LABELS = {
  rank: 'Rank',
  title: 'Title',
  psn: 'PSN',
} as const;

export function collectionNameTakenError(name: string): string {
  return `You already have a collection named "${name}".`;
}
