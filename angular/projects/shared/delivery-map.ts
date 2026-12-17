import { AfterViewInit, ChangeDetectionStrategy, Component, computed, effect, ElementRef, input, OnDestroy, OnInit, output, signal, viewChild } from '@angular/core';

export interface DeliveryPoint { latitude: number; longitude: number }
interface Tile { key: string; url: string; left: number; top: number }
const SIZE = 256;
const MAX_LAT = 85.05112878;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const meta = (name: string) => document.querySelector<HTMLMetaElement>('meta[name="' + name + '"]')?.content;
const wrap = (value: number, span: number) => ((value % span) + span) % span;

function project(point: DeliveryPoint, zoom: number) {
  const world = SIZE * 2 ** zoom;
  const latitude = clamp(point.latitude, -MAX_LAT, MAX_LAT) * Math.PI / 180;
  return { x: (point.longitude + 180) / 360 * world,
    y: (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2 * world };
}
function unproject(x: number, y: number, zoom: number): DeliveryPoint {
  const world = SIZE * 2 ** zoom;
  return { longitude: wrap(x, world) / world * 360 - 180,
    latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, world) / world))) * 180 / Math.PI };
}

@Component({
  selector: 'app-delivery-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #viewport class="map" dir="ltr" tabindex="0" role="group" [attr.aria-label]="label()" (keydown)="key($event)"
      (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up($event)" (pointercancel)="cancel()">
      @for (tile of tiles(); track tile.key) {
        <img class="map-tile" [src]="tile.url" [style.left.px]="tile.left" [style.top.px]="tile.top" width="256" height="256" alt="" draggable="false" (error)="tileError.set(true)" />
      }
      @if (marker(); as position) {
        <span class="map-marker" [style.left.px]="position.x" [style.top.px]="position.y" [attr.aria-label]="label()" role="img"></span>
      }
      @if (!readonly()) { <span class="map-crosshair" aria-hidden="true">+</span> }
      <div class="map-controls" (pointerdown)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
        <button type="button" aria-label="Zoom in" (click)="zoomBy(1)" [disabled]="zoom() >= 18">+</button>
        <button type="button" aria-label="Zoom out" (click)="zoomBy(-1)" [disabled]="zoom() <= 2">−</button>
      </div>
      <div class="map-attribution" (pointerdown)="$event.stopPropagation()">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
        @if (attribution) { · {{ attribution }} }
      </div>
    </div>
    @if (!readonly()) {
      <div class="location-actions"><button type="button" (click)="chooseCenter()">{{ selectCenterLabel() }}</button>
        <button type="button" (click)="locate()">{{ locateLabel() }}</button></div>
    }
    @if (point(); as selected) { <p class="map-coordinates" dir="ltr" aria-live="polite">{{ selected.latitude.toFixed(6) }}, {{ selected.longitude.toFixed(6) }}</p> }
    @if (tileError()) { <p role="status">{{ mapErrorLabel() }}</p> }
    @if (locationError()) { <p role="status">{{ locationErrorLabel() }}</p> }
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .map { position:relative; height:300px; overflow:hidden; background:#e2e8e5; border:1px solid #aeb9b6; border-radius:12px; touch-action:none; cursor:crosshair; isolation:isolate; user-select:none; }
    .map-tile { position:absolute; width:256px; height:256px; max-width:none; pointer-events:none; }
    .map-marker { position:absolute; z-index:2; width:29px; height:29px; border-radius:50% 50% 50% 0; transform:translate(-50%,-100%) rotate(-45deg); background:#d13545; border:3px solid white; box-shadow:0 2px 6px #0006; cursor:grab; }
    .map-marker::after { content:''; position:absolute; width:8px; height:8px; border-radius:50%; background:white; top:7px; left:7px; }
    .map-crosshair { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); color:#263238; font-size:26px; font-weight:700; line-height:1; text-shadow:0 0 3px white,0 0 6px white; pointer-events:none; }
    .map-controls { position:absolute; z-index:3; left:10px; top:10px; display:grid; gap:4px; }
    .map-controls button { width:42px; height:42px; background:white; color:#263238; border:1px solid #b5c3c0; padding:0; border-radius:8px; font-size:24px; cursor:pointer; }
    .map-attribution { position:absolute; z-index:3; bottom:0; right:0; font-size:11px; background:#fffffff0; color:#29343c; padding:3px 6px; max-width:100%; }
    .map-attribution a { color:#164e78; }
    .location-actions { display:flex; flex-wrap:wrap; gap:8px; margin-block:8px; }
    .location-actions button { padding:8px 12px; border:1px solid #aeb9b6; border-radius:8px; background:transparent; color:inherit; cursor:pointer; }
    .map-coordinates { font-size:12px; margin-block:6px; overflow-wrap:anywhere; }
    @media(max-width:600px){ .map { height:260px; } }
  `],
})
export class DeliveryMap implements OnInit, AfterViewInit, OnDestroy {
  readonly point = input<DeliveryPoint | null>(null);
  readonly readonly = input(false);
  readonly label = input('Delivery location map');
  readonly selectCenterLabel = input('Select map center');
  readonly locateLabel = input('Use current location');
  readonly mapErrorLabel = input('Map tiles could not load. Check your connection.');
  readonly locationErrorLabel = input('Current location is unavailable.');
  readonly pointChange = output<DeliveryPoint>();
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly tileUrl = meta('map-tile-url') || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  readonly attribution = meta('map-attribution') || '';
  readonly tileError = signal(false);
  readonly locationError = signal(false);
  readonly zoom = signal(13);
  private readonly center = signal<DeliveryPoint>({ latitude: 35.6892, longitude: 51.389 });
  private readonly size = signal({ width: 320, height: 300 });
  private observer?: ResizeObserver;
  private lastReadOnlyPoint = '';
  private gesture?: { id: number; x: number; y: number; originX: number; originY: number; marker: boolean; moved: boolean };
  private readonly origin = computed(() => {
    const center = project(this.center(), this.zoom());
    return { x: center.x - this.size().width / 2, y: center.y - this.size().height / 2 };
  });
  readonly tiles = computed(() => {
    const origin = this.origin(), size = this.size(), zoom = this.zoom(), count = 2 ** zoom;
    const tiles: Tile[] = [];
    for (let x = Math.floor(origin.x / SIZE); x < Math.ceil((origin.x + size.width) / SIZE); x++) {
      for (let y = Math.max(0, Math.floor(origin.y / SIZE)); y < Math.min(count, Math.ceil((origin.y + size.height) / SIZE)); y++) {
        tiles.push({ key: zoom + '/' + x + '/' + y, left: x * SIZE - origin.x, top: y * SIZE - origin.y,
          url: this.tileUrl.replace('{z}', String(zoom)).replace('{x}', String(wrap(x, count))).replace('{y}', String(y)) });
      }
    }
    return tiles;
  });
  readonly marker = computed(() => {
    const selected = this.point();
    if (!selected) return null;
    const zoom = this.zoom(), world = SIZE * 2 ** zoom, origin = this.origin();
    const p = project(selected, zoom);
    const x = wrap(p.x - origin.x + world / 2, world) - world / 2;
    return { x, y: p.y - origin.y };
  });
  constructor() {
    effect(() => {
      const selected = this.point();
      if (!this.readonly() || !selected) return;
      const key = selected.latitude + ',' + selected.longitude;
      if (key !== this.lastReadOnlyPoint) {
        this.lastReadOnlyPoint = key; this.center.set(selected); this.zoom.set(16);
      }
    });
  }
  ngOnInit(): void {
    const latitude = Number(meta('map-center-lat') || 35.6892), longitude = Number(meta('map-center-lon') || 51.389);
    const selected = this.point();
    if (selected) { this.center.set(selected); this.zoom.set(16); }
    else if (Number.isFinite(latitude) && Math.abs(latitude) <= MAX_LAT && Number.isFinite(longitude) && Math.abs(longitude) <= 180) this.center.set({ latitude, longitude });
  }
  ngAfterViewInit(): void {
    const element = this.viewport().nativeElement;
    const resize = () => { if (element.clientWidth) this.size.set({ width: element.clientWidth, height: element.clientHeight }); };
    resize();
    if (typeof ResizeObserver !== 'undefined') { this.observer = new ResizeObserver(resize); this.observer.observe(element); }
  }
  ngOnDestroy(): void { this.observer?.disconnect(); }
  zoomBy(delta: number): void { this.zoom.update(z => clamp(z + delta, 2, 18)); }
  private pick(clientX: number, clientY: number): void {
    const rect = this.viewport().nativeElement.getBoundingClientRect(), origin = this.origin();
    this.pointChange.emit(unproject(origin.x + clientX - rect.left, origin.y + clientY - rect.top, this.zoom()));
  }
  down(event: PointerEvent): void {
    if (event.button !== 0 || this.gesture) return;
    const center = project(this.center(), this.zoom());
    this.gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, originX: center.x, originY: center.y,
      marker: !this.readonly() && (event.target as HTMLElement).classList.contains('map-marker'), moved: false };
    this.viewport().nativeElement.setPointerCapture(event.pointerId);
  }
  move(event: PointerEvent): void {
    const g = this.gesture;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX - g.x, dy = event.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) < 5) return;
    g.moved = true;
    if (g.marker) this.pick(event.clientX, event.clientY);
    else this.center.set(unproject(g.originX - dx, g.originY - dy, this.zoom()));
  }
  up(event: PointerEvent): void {
    const g = this.gesture;
    if (!g || g.id !== event.pointerId) return;
    if (!this.readonly() && (!g.moved || g.marker)) this.pick(event.clientX, event.clientY);
    this.cancel();
  }
  cancel(): void { this.gesture = undefined; }
  chooseCenter(): void { if (!this.readonly()) this.pointChange.emit(this.center()); }
  locate(): void {
    this.locationError.set(false);
    if (!navigator.geolocation) { this.locationError.set(true); return; }
    navigator.geolocation.getCurrentPosition(position => {
      const selected = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      this.center.set(selected); this.zoom.set(16); this.pointChange.emit(selected);
    }, () => this.locationError.set(true), { timeout: 10000 });
  }
  key(event: KeyboardEvent): void {
    const offsets: Record<string, [number, number]> = { ArrowLeft: [-70,0], ArrowRight: [70,0], ArrowUp: [0,-70], ArrowDown: [0,70] };
    const offset = offsets[event.key];
    if (offset) {
      const center = project(this.center(), this.zoom());
      this.center.set(unproject(center.x + offset[0], center.y + offset[1], this.zoom())); event.preventDefault();
    } else if (event.key === 'Enter' || event.key === ' ') { this.chooseCenter(); event.preventDefault(); }
    else if (event.key === '+' || event.key === '-') { this.zoomBy(event.key === '+' ? 1 : -1); event.preventDefault(); }
  }
}
