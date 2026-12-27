import type { RunOptions } from 'axe-core';

export const AXE_TAGS = {
  wcag2a: 'wcag2a',
  wcag2aa: 'wcag2aa',
  wcag21a: 'wcag21a',
  wcag21aa: 'wcag21aa',
} as const;

export const AXE_WCAG_AA_RUN: RunOptions = {
  runOnly: { type: 'tag', values: [AXE_TAGS.wcag2a, AXE_TAGS.wcag2aa, AXE_TAGS.wcag21a, AXE_TAGS.wcag21aa] },
};
