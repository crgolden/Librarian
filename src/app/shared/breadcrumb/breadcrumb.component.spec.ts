import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreadcrumbComponent, BreadcrumbItem } from './breadcrumb.component';
import { APP_URLS } from '../../app-paths';
import { randomUUID } from 'node:crypto';

const SINGLE_LINK = 1;

function configure(items: BreadcrumbItem[]): ComponentFixture<BreadcrumbComponent> {
  TestBed.configureTestingModule({
    imports: [BreadcrumbComponent],
    providers: [provideRouter([])],
  });
  const fixture = TestBed.createComponent(BreadcrumbComponent);
  fixture.componentRef.setInput('items', items);
  fixture.detectChanges();
  return fixture;
}

describe('BreadcrumbComponent', () => {
  it('renders nothing when items is empty', () => {
    const fixture = configure([]);
    expect((fixture.nativeElement as HTMLElement).querySelector('#breadcrumb')).toBeNull();
  });

  it('renders every non-last item as a link and the last item as plain text', () => {
    const parentLabel = randomUUID();
    const currentLabel = randomUUID();
    const fixture = configure([{ label: parentLabel, link: [APP_URLS.profile] }, { label: currentLabel }]);
    const compiled: HTMLElement = fixture.nativeElement;

    const link = compiled.querySelector('a');
    expect(link?.textContent).toContain(parentLabel);
    expect(link?.getAttribute('href')).toBe(APP_URLS.profile);

    const current = compiled.querySelector('#breadcrumb-current');
    expect(current?.textContent).toContain(currentLabel);
    expect(compiled.querySelectorAll('a')).toHaveLength(SINGLE_LINK);
  });
});
