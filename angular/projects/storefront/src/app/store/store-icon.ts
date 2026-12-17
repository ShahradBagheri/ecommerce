import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const paths = {
  account: 'M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2 M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  bag: 'M5 8h14l2 13H3L5 8Z M8 9V7a4 4 0 0 1 8 0v2',
  bird: 'M16 7h.01 M3 18h8a8 8 0 0 0 8-8V8l3-2-3-1a4 4 0 0 0-7 0L3 18Z M11 18v4 M7 12l5 2',
  cat: 'M4 13V4l5 4c2-1 4-1 6 0l5-4v9c0 5-3 8-8 8s-8-3-8-8Z M8 13h.01 M16 13h.01 M10 17l2-1 2 1',
  close: 'M6 6l12 12M18 6 6 18',
  dog: 'M7 6 3 8l1 7 4-1 M17 6l4 2-1 7-4-1 M7 7c2-4 8-4 10 0l1 8c0 4-3 6-6 6s-6-2-6-6l1-8Z M9 11h.01 M15 11h.01 M11 16h2',
  fish: 'M3 9c6-7 13-4 15 3-2 7-9 10-15 3L1 18V6l2 3Z M18 12l4-3v6l-4-3Z M13 10h.01',
  filter: 'M4 7h16 M4 17h16 M8 4v6 M16 14v6',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  house: 'm3 10 9-7 9 7v10H3z M9 20v-6h6v6',
  left: 'M20 12H4 M10 6l-6 6 6 6',
  right: 'M4 12h16 M14 6l6 6-6 6',
  moon: 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
  package: 'm3 7 9-4 9 4v10l-9 4-9-4V7Z M3 7l9 4 9-4 M12 11v10 M7.5 5l9 4',
  paw: 'M8 16c1-1 2-4 4-4s3 3 4 4c2 2 1 5-1 5-1 0-2-1-3-1s-2 1-3 1c-2 0-3-3-1-5Z M5 10c1 1 2 3 0 4s-4-2-3-4c.5-1 2-1 3 0Z M10 6c1 2 1 4-1 4-2 0-3-3-2-5 1-1 2-1 3 1Z M14 6c-1 2-1 4 1 4 2 0 3-3 2-5-1-1-2-1-3 1Z M19 10c-1 1-2 3 0 4s4-2 3-4c-.5-1-2-1-3 0Z',
  shield: 'M12 2 3.5 5.5V11c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5.5Z M8.5 11.7l2.4 2.4 4.7-5',
  headset: 'M3 13v-2a9 9 0 0 1 18 0v5h-3v-6h3 M3 10h3v6H3z M6 10c1-7 11-7 12 0v3a6 6 0 0 1-12 0 M4 22l6-3h4l6 3',
  medal: 'M8 16v6l4-2 4 2v-6 M10 3q2-3 4 0l3 .5 1 3q4 2 1 5l-.5 3-3 1q-3 4-6 1l-3-.5-1-3q-4-3-1-6l.5-3Z M9 9.5l2 2 4-4',
  returns: 'M3 7a10 10 0 1 1-1 6 M3 2v5h5 M7 10l5-2 5 2v6l-5 2-5-2z M7 10l5 2 5-2 M12 12v6',
  up: 'M12 20V4 M5 11l7-7 7 7',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z M15 15l5 5',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M19 5l-1 1 M6 18l-1 1',
} as const;

export type StoreIconName = keyof typeof paths;

@Component({
  selector: 'app-store-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: ':host { display: inline-flex; flex: none; }',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path [attr.d]="paths[name()]" />
    </svg>
  `,
})
export class StoreIcon {
  readonly name = input.required<StoreIconName>();
  readonly size = input(20);
  protected readonly paths = paths;
}
