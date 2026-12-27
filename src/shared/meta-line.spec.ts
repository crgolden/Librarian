import { META_SEPARATOR, metaLineOf } from './meta-line';
import { newText } from '@crgolden/modules/testing';

describe('metaLineOf', () => {
  it('joins every part in order', () => {
    const first = newText();
    const second = newText();

    expect(metaLineOf(first, second)).toBe([first, second].join(META_SEPARATOR));
  });

  it('leaves out a missing part and its separator', () => {
    const known = newText();

    expect(metaLineOf(null, known)).toBe(known);
    expect(metaLineOf(known, null)).toBe(known);
  });

  it('is null when nothing is known', () => {
    expect(metaLineOf(null, null)).toBeNull();
  });
});
