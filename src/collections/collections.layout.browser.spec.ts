import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, type Params } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { page, userEvent } from 'vitest/browser';
import { newId, newPercent, newText } from '@crgolden/modules/testing';
import e2eSettings from '../../e2e/e2e-settings.json';
import { APP_PATHS, ROUTE_DATA_KEYS } from '../app/app-paths';
import { CURATOR_API } from '../curator/curator-api';
import {
  SIZE_SOURCES,
  type CollectionGameResponse,
  type CollectionPreviewResponse,
  type SizeSource,
} from '../curator/curator.models';
import { resolveTestComponentResources } from '../test-setup-resources.browser';
import { CollectionsComponent } from './collections.component';
import { COLLECTIONS_MODES } from './collections.resolver';

const TOP_RANK = 1;

const NO_TITLES = 0;

function newGame(sizeSource: SizeSource): CollectionGameResponse {
  return {
    game_id: newId(),
    title: newText(),
    genre: newText(),
    aaa_tier: null,
    franchise: newText(),
    composite_score: newPercent(),
    rank_score: TOP_RANK,
    size_gb: newPercent(),
    percent_completed: null,
    size_source: sizeSource,
  };
}

function paintedColorOf(token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function required(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`${selector} is not in the DOM, so it cannot be measured.`);
  }
  return element;
}

describe('A collection preview in a real browser', () => {
  it('paints an unmeasured size as ordinary metadata and a measured one as measured', async () => {
    const queryParams: Params = {};
    await page.viewport(e2eSettings.viewports.desktop.width, e2eSettings.viewports.desktop.height);
    await TestBed.configureTestingModule({
      imports: [CollectionsComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([{ path: APP_PATHS.collections, children: [] }]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
              data: { [ROUTE_DATA_KEYS.collections]: { mode: COLLECTIONS_MODES.list, definitions: [], consoles: [] }, [ROUTE_DATA_KEYS.genres]: [] },
              queryParams,
            },
            queryParams: new BehaviorSubject<Params>(queryParams).asObservable(),
          },
        },
      ],
    }).compileComponents();
    await resolveTestComponentResources();
    const fixture = TestBed.createComponent(CollectionsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await userEvent.click(required('#collections-new'));
    await userEvent.click(required('#collection-preview'));
    const included = [newGame(SIZE_SOURCES.measured), newGame(SIZE_SOURCES.default)];
    const preview: CollectionPreviewResponse = {
      included,
      excluded: [],
      included_total: included.length,
      excluded_total: NO_TITLES,
      included_game_ids: [],
      used_gb: null,
      ignored_filters: [],
      excluded_for_missing_trophy_data: NO_TITLES,
    };

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url === CURATOR_API.collectionsPreview)
      .flush(preview);
    await expect.poll(() => document.querySelector('#preview-included-size-source-1') !== null).toBe(true);

    const muted = paintedColorOf('--color-text-muted');
    const danger = paintedColorOf('--color-danger');
    expect(muted, 'the token probe cannot tell muted from danger, so it proves nothing').not.toBe(danger);
    const unmeasured = getComputedStyle(required('#preview-included-size-source-1')).color;
    expect(unmeasured, 'the majority rung is painted as an alarm rather than as ordinary metadata').toBe(muted);
    expect(unmeasured).not.toBe(danger);
    expect(getComputedStyle(required('#preview-included-size-source-0')).color, 'a measured size is not marked as such').toBe(
      paintedColorOf('--color-ok'),
    );
  });
});
