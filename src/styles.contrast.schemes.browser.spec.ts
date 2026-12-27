import { newNonNegativeBelow } from '@crgolden/modules/testing';
import { CANVAS_CONTEXT_TYPES } from '../e2e/markup-constants';
import { WCAG_CONTRAST_MINIMUMS, WCAG_RELATIVE_LUMINANCE } from '../e2e/wcag-constants';
import e2eSettings from '../e2e/e2e-settings.json';

const SAMPLE_SIDE_PX = 1;

const CANVAS_ORIGIN = 0;

interface Pair {
  name: string;
  foreground: string;
  background: string;
  minimum: number;
}

function wcagMinimum(kind: string): number {
  const minimums: Readonly<Record<string, number | undefined>> = WCAG_CONTRAST_MINIMUMS;
  const minimum = minimums[kind];
  if (minimum === undefined) {
    throw new Error(`e2e-settings.json names the contrast minimum '${kind}', which WCAG_CONTRAST_MINIMUMS does not declare.`);
  }
  return minimum;
}

function newSentinelColor(): string {
  const channel = () => newNonNegativeBelow(WCAG_RELATIVE_LUMINANCE.channelMaximum + 1);
  return `rgb(${channel()}, ${channel()}, ${channel()})`;
}

function measure(pairs: readonly Pair[]): { name: string; minimum: number; ratio: number }[] {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIDE_PX;
  canvas.height = SAMPLE_SIDE_PX;
  const context = canvas.getContext(CANVAS_CONTEXT_TYPES.twoDimensional);
  if (context === null) {
    throw new Error('The browser offers no 2d canvas, so no token can be measured.');
  }
  const root = getComputedStyle(document.documentElement);
  const sentinel = newSentinelColor();
  context.fillStyle = sentinel;
  const sentinelAsParsed = context.fillStyle;

  const channels = (token: string): [number, number, number] => {
    const declared = root.getPropertyValue(token).trim();
    if (declared.length === 0) {
      throw new Error(`token ${token} resolves to nothing`);
    }
    context.fillStyle = sentinel;
    context.fillStyle = declared;
    if (context.fillStyle === sentinelAsParsed) {
      throw new Error(`token ${token} (${declared}) was rejected by Canvas2D`);
    }
    context.clearRect(CANVAS_ORIGIN, CANVAS_ORIGIN, SAMPLE_SIDE_PX, SAMPLE_SIDE_PX);
    context.fillRect(CANVAS_ORIGIN, CANVAS_ORIGIN, SAMPLE_SIDE_PX, SAMPLE_SIDE_PX);
    const [r, g, b] = context.getImageData(CANVAS_ORIGIN, CANVAS_ORIGIN, SAMPLE_SIDE_PX, SAMPLE_SIDE_PX).data;
    return [r, g, b];
  };

  const luminance = (rgb: [number, number, number]): number => {
    const [r, g, b] = rgb.map((value) => {
      const channel = value / WCAG_RELATIVE_LUMINANCE.channelMaximum;
      return channel <= WCAG_RELATIVE_LUMINANCE.linearThreshold
        ? channel / WCAG_RELATIVE_LUMINANCE.linearDivisor
        : Math.pow((channel + WCAG_RELATIVE_LUMINANCE.gammaOffset) / WCAG_RELATIVE_LUMINANCE.gammaDivisor, WCAG_RELATIVE_LUMINANCE.gammaExponent);
    });
    return WCAG_RELATIVE_LUMINANCE.redWeight * r + WCAG_RELATIVE_LUMINANCE.greenWeight * g + WCAG_RELATIVE_LUMINANCE.blueWeight * b;
  };

  return pairs.map((pair) => {
    const a = luminance(channels(pair.foreground));
    const b = luminance(channels(pair.background));
    const ratio = (Math.max(a, b) + WCAG_RELATIVE_LUMINANCE.flare) / (Math.min(a, b) + WCAG_RELATIVE_LUMINANCE.flare);
    return { name: pair.name, minimum: pair.minimum, ratio: Number(ratio.toFixed(e2eSettings.contrastRatioDecimals)) };
  });
}

describe('Palette contrast in the active color scheme', () => {
  it('clears the WCAG bar for every documented pair', () => {
    const pairs: Pair[] = e2eSettings.contrastPairs.map((pair) => ({ ...pair, minimum: wcagMinimum(pair.minimum) }));

    const measured = measure(pairs);

    expect(
      measured.filter((entry) => entry.ratio < entry.minimum),
      "DESIGN.md's Colors table is the summary; this is the check",
    ).toEqual([]);
  });
});
