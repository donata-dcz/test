import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import about from '../../public/about.json';
import { App } from './app';
import { i18nProviders } from './i18n';

async function mounted() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      i18nProviders,
    ],
  });
  const fixture = TestBed.createComponent(App);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  TestBed.inject(HttpTestingController).expectOne('/about.json').flush(about);
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

async function choose(fixture: Awaited<ReturnType<typeof mounted>>, id: string, value: string) {
  const el = fixture.nativeElement.querySelector('#' + id) as HTMLSelectElement;
  el.value = value;
  el.dispatchEvent(new Event(id === 'lang' ? 'change' : 'input'));
  el.dispatchEvent(new Event('change'));
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('PoC', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('builds the choices from the catalogue and shows the automation', async () => {
    const f = await mounted();
    await choose(f, 'action', 'github.issue_assigned');
    await choose(f, 'reaction', 'notion.create_task');
    expect(f.nativeElement.querySelector('[role=status]').textContent).toContain(
      'when "an issue is assigned to me (GitHub)", then "create a task (Notion)"',
    );
  });

  it('switches to French', async () => {
    const f = await mounted();
    await choose(f, 'lang', 'fr');
    expect(f.nativeElement.querySelector('label[for=action]').textContent).toBe('Quand ceci arrive (Action)');
  });

  it('has no automatic accessibility violation (contrast is not measurable in jsdom)', async () => {
    const f = await mounted();
    const r = await axe.run(f.nativeElement as HTMLElement, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.html).join(' | '))).toEqual([]);
  });
});
