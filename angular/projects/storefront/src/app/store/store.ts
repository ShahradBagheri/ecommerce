import { rialFormatter } from '../money';
import { NgTemplateOutlet } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AfterViewInit, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, ParamMap, Router, RouterLink, UrlTree } from '@angular/router';
import { catchError, defaultIfEmpty, EMPTY, filter, finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { ShowcaseResponse } from '@shared/showcase';
import {
  BrandResponse, CartResponse, CategoryResponse, Page, ProductCardResponse, ProductDetailsResponse, ProductSortType,
  ProductStockType, ProductVariantDetailsResponse, StoreSettings, SubcategoryResponse,
} from '../api-models';
import en from '../locales/en/translation.json';
import es from '../locales/es/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';
import { StoreIcon, StoreIconName } from './store-icon';
import { StoreSelect } from './store-select';
import { CustomerSession } from '../account/customer-session';
import { RichDescriptionPipe } from './rich-description-pipe';

const tones = ['lilac', 'peach', 'mint', 'blue'] as const;
const productTones = ['lilac', 'peach', 'mint', 'blue', 'cream'];
const pets = [
  { label: 'cats', query: 'catsQuery', match: /^(cats?|گربه)$/i, icon: 'cat', tone: 'lilac' },
  { label: 'dogs', query: 'dogsQuery', match: /^(dogs?|سگ)$/i, icon: 'dog', tone: 'peach' },
  { label: 'birds', query: 'birdsQuery', match: /^(birds?|پرنده|پرندگان(?:\s+و\s+جوندگان)?)$/i, icon: 'bird', tone: 'mint' },
  { label: 'fish', query: 'fishQuery', match: /^(fish|ماهی)$/i, icon: 'fish', tone: 'blue' },
] as const;

interface ProductShelf {
  key: string;
  title: string;
  filter?: { sort: string } | { subcategory: number };
  products: ProductCardResponse[];
}

@Component({
  selector: 'app-store',
  imports: [RouterLink, NgTemplateOutlet, StoreIcon, StoreSelect, RichDescriptionPipe],
  templateUrl: './store.html',
  styleUrl: './store.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Store implements AfterViewInit {
  @ViewChild('cartDialog') private cartDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('categoryDialog') private categoryDialog?: ElementRef<HTMLDialogElement>;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly currentUrl = toSignal(this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    map(event => event.urlAfterRedirects),
  ), { initialValue: this.router.url });
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  private readonly destroyRef = inject(DestroyRef);
  private readonly desktopLayout = matchMedia('(min-width: 900px)');
  private readonly language = document.documentElement.lang;
  private readonly numbers = new Intl.NumberFormat(this.language, { maximumFractionDigits: 2 });

  readonly words = ({ en, es, fa, fr })[this.language as 'en' | 'es' | 'fa' | 'fr'] ?? fa;
  readonly copy = this.words.home;
  readonly rtl = this.language === 'fa';
  readonly arrow = this.rtl ? 'left' : 'right';
  readonly mode = (this.route.snapshot.data['mode'] ?? 'home') as 'home' | 'catalog' | 'product';
  readonly footer = this.words.footer;
  readonly year = new Date().getFullYear();
  readonly features: { icon: StoreIconName; label: string }[] = [
    { icon: 'shield', label: this.footer.safeShipping },
    { icon: 'headset', label: this.footer.support },
    { icon: 'medal', label: this.footer.authenticity },
    { icon: 'returns', label: this.footer.moneyBack },
  ];
  readonly navIndex = this.mode === 'catalog' ? 1 : 0;
  readonly previousNavIndex = this.readPreviousNavIndex();
  readonly cartPreviousIndex = signal(this.navIndex);
  readonly cartNavIndex = signal(2);

  private readPreviousNavIndex(): number {
    try {
      const previous = sessionStorage.getItem('storefrontNavIndex');
      sessionStorage.setItem('storefrontNavIndex', String(this.navIndex));
      return previous !== null && /^[0-3]$/.test(previous) ? Number(previous) : this.navIndex;
    } catch { return this.navIndex; }
  }
  private readonly session = inject(CustomerSession);
  readonly signedIn = computed(() => !!this.session.token());
  readonly settings = signal<StoreSettings | null>(null);
  readonly categories = signal<CategoryResponse[]>([]);
  readonly categoryMenu = signal<'hover' | 'open' | null>(null);
  private readonly menuCategoryId = signal<number | null>(null);
  readonly menuCategory = computed(() => {
    const categories = this.categories();
    return categories.find(item => item.id === this.menuCategoryId()) ?? categories[0];
  });
  readonly menuSubcategories = computed(() =>
    [...(this.menuCategory()?.subcategories ?? [])].sort((a, b) => a.priority - b.priority));
  readonly subcategories = signal<SubcategoryResponse[]>([]);
  readonly brands = signal<BrandResponse[]>([]);
  readonly selectedBrands = signal<number[]>([]);
  readonly selectedProducts = signal<number[]>([]);
  readonly draftBrands = signal<number[]>([]);
  readonly related = signal<ProductCardResponse[]>([]);
  readonly selectedCategory = signal('');
  readonly selectedSubcategory = signal('');
  readonly selectedSort = signal('');
  readonly draftCategory = signal('');
  readonly draftSubcategory = signal('');
  readonly draftSort = signal('');
  readonly visibleSubcategories = computed(() => {
    const categories = this.draftCategory().split(',').filter(Boolean).map(Number);
    return this.subcategories().filter(item => !categories.length || categories.includes(item.categoryId));
  });
  readonly best = signal<ProductCardResponse[]>([]);
  readonly newest = signal<ProductCardResponse[]>([]);
  readonly subcategoryShelves = signal<ProductShelf[]>([]);
  readonly showcases = signal<ShowcaseResponse[]>([]);
  readonly showcasesLoading = signal(true);
  readonly showcaseSlots = computed(() => {
    const slots: ShowcaseResponse[][] = [];
    let pendingMiniSlot: ShowcaseResponse[] | undefined;
    for (const item of this.showcases()) {
      if (item.mini && pendingMiniSlot) {
        pendingMiniSlot.push(item);
        pendingMiniSlot = undefined;
      } else {
        const slot = [item];
        slots.push(slot);
        if (item.mini) pendingMiniSlot = slot;
      }
    }
    return slots;
  });
  readonly heroColor = signal('#d1ecfb');
  readonly heroInk = signal('#172a35');
  readonly heroImageRatio = signal(1.5);
  private readonly defaultHeroImage = 'home/pet-hero.jpg';
  private readonly customHeroFailed = signal(false);
  readonly heroImage = computed(() => {
    const customImage = this.imageUrl(this.settings()?.heroImageUrl?.trim());
    return !this.customHeroFailed() && customImage ? customImage : this.defaultHeroImage;
  });
  readonly bestLoading = signal(true);
  readonly searchText = signal('');
  readonly catalog = signal<Page<ProductCardResponse> | null>(null);
  readonly catalogLoading = signal(false);
  readonly catalogError = signal(false);
  readonly product = signal<ProductDetailsResponse | null>(null);
  readonly productLoading = signal(false);
  readonly selectedVariantId = signal<number | null>(null);
  readonly quantity = signal(1);
  readonly adding = signal(false);
  readonly addMessage = signal('');
  readonly cart = signal<CartResponse | null>(null);
  readonly cartLoading = signal(false);
  readonly cartError = signal(false);
  readonly updatingCart = signal(false);
  readonly cartIssue = signal<{ id: number; message: string } | null>(null);
  readonly productTones = productTones;
  private readonly percentage = new Intl.NumberFormat(this.language, { style: 'percent', maximumFractionDigits: 0 });

  discountLabel(base: number, sale: number): string {
    if (base <= 0 || sale < 0 || sale >= base) return '';
    const savings = (base - sale) / base;
    return savings < .01 || (savings >= .995 && sale > 0) ? '' : this.percentage.format(-savings);
  }

  readonly storeName = computed(() => {
    const name = this.settings()?.storeName?.trim();
    return name && name !== 'default' ? name : this.copy.storeName;
  });
  readonly copyright = computed(() => this.footer.copyright.replace('{{year}}', String(this.year)).replace('{{storeName}}', this.storeName()));
  readonly logo = computed(() => {
    return this.imageUrl(this.settings()?.logoUrl);
  });
  readonly shortcuts = computed(() => {
    const categories = this.categories();
    return categories.length ? categories.slice(0, 4).map((category, index) => {
      const pet = pets.find(item => item.match.test(category.name.trim()));
      return { label: category.name, params: { category: category.id }, icon: (pet?.icon ?? 'paw') as StoreIconName,
        tone: pet?.tone ?? tones[index] };
    }) : pets.map(pet => ({
      label: this.copy[pet.label], params: { q: this.copy[pet.query] }, icon: pet.icon, tone: pet.tone,
    }));
  });
  readonly categoryOptions = computed(() => [{ value: '', label: this.words.search.allCategories },
    ...(this.draftCategory().includes(',') ? [{
      value: this.draftCategory(), label: this.words.search.category + ' (' + this.number(this.draftCategory().split(',').length) + ')',
    }] : []),
    ...this.categories().map(item => ({ value: String(item.id), label: item.name }))]);
  readonly subcategoryOptions = computed(() => [{ value: '', label: this.words.search.allSubcategories }, ...(this.draftSubcategory().includes(',') ? [{
    value: this.draftSubcategory(), label: this.words.search.subcategory + ' (' + this.number(this.draftSubcategory().split(',').length) + ')',
  }] : []), ...this.visibleSubcategories().map(item => ({ value: String(item.id), label: item.name }))]);
  readonly sortOptions = [{ value: '', label: this.copy.defaultSort }, { value: 'new', label: this.words.product.newProducts }, { value: 'popular', label: this.words.product.topSellers }];
  readonly hasDraftFilters = computed(() => !!(this.draftCategory() || this.draftSubcategory() || this.draftSort() || this.draftBrands().length));
  readonly activeFilters = computed(() => {
    const chips: { key: string; label: string; remove: Record<string, number[] | null> }[] = [];
    const category = this.selectedCategory();
    const subcategory = this.selectedSubcategory();
    const sort = this.sortOptions.find(option => option.value === this.selectedSort());
    const brands = this.selectedBrands();
    if (this.searchText()) chips.push({ key: 'q', label: this.searchText(), remove: { q: null } });
    const categoryIds = category.split(',').filter(Boolean).map(Number);
    for (const id of categoryIds) {
      const remaining = categoryIds.filter(other => other !== id);
      chips.push({
        key: 'category-' + id, label: this.categories().find(item => item.id === id)?.name ?? this.words.search.category,
        remove: { category: remaining.length ? remaining : null },
      });
    }
    if (this.selectedProducts().length) {
      chips.push({ key: 'product', label: this.copy.showcase, remove: { product: null } });
    }
    const ids = subcategory.split(',').filter(Boolean).map(Number);
    for (const id of ids) {
      const remaining = ids.filter(other => other !== id);
      chips.push({
        key: 'subcategory-' + id, label: this.subcategories().find(item => item.id === id)?.name ?? this.words.search.subcategory,
        remove: { subcategory: remaining.length ? remaining : null },
      });
    }
    for (const id of brands) {
      const remaining = brands.filter(brand => brand !== id);
      chips.push({
        key: 'brand-' + id, label: this.brands().find(item => item.id === id)?.name ?? this.words.search.brands + ' ' + this.number(id),
        remove: { brand: remaining.length ? remaining : null },
      });
    }
    if (sort?.value) chips.push({ key: 'sort', label: sort.label, remove: { sort: null } });
    return chips;
  });

  readonly variantOptions = computed(() => (this.product()?.productVariantDetails ?? []).map(item => ({ value: String(item.id), label: item.name })));
  readonly selectedVariant = computed(() =>
    this.product()?.productVariantDetails.find(variant => variant.id === this.selectedVariantId()));
  readonly productSections = computed<ProductShelf[]>(() => {
    if (this.mode === 'product') {
      return this.related().length ? [{ key: 'related', title: this.words.product.relatedProducts, products: this.related() }] : [];
    }
    if (this.mode === 'catalog') {
      const products = this.catalog()?.content;
      return products?.length ? [{ key: 'catalog', title: this.words.navbar.products, products }] : [];
    }
    return [
      { key: 'popular', title: this.words.product.topSellers, filter: { sort: 'popular' }, products: this.best() },
      { key: 'new', title: this.words.product.newProducts, filter: { sort: 'new' }, products: this.newest() },
      ...this.subcategoryShelves(),
    ].filter(section => section.products.length > 0);
  });
  readonly cartBusy = computed(() => this.updatingCart() || this.adding());
  readonly cartCount = computed(() => this.cart()?.items.reduce((count, item) => count + item.quantity, 0) ?? 0);
  readonly cartSubtotal = computed(() => this.cart()?.items.reduce((total, item) => total + (item.pricePerUnit ?? 0) * item.quantity, 0) ?? 0);

  constructor() {
    const closeCategoryDrawerOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) this.categoryDialog?.nativeElement.close();
    };
    this.desktopLayout.addEventListener('change', closeCategoryDrawerOnDesktop);
    this.destroyRef.onDestroy(() => this.desktopLayout.removeEventListener('change', closeCategoryDrawerOnDesktop));
    this.loadCart();
    this.read<StoreSettings>('/store-settings/load').subscribe(settings => this.settings.set(settings));
    this.read<CategoryResponse[]>('/category/all').subscribe(items =>
      this.categories.set([...items].sort((a, b) => a.priority - b.priority)));
    if (this.mode === 'home') {
      this.read<Page<ProductCardResponse>>('/product/card/topSellers', { size: 10 }).pipe(
        finalize(() => this.bestLoading.set(false)),
      ).subscribe(page => this.best.set(page.content));
      this.read<Page<ProductCardResponse>>('/product/card/new', { size: 10 }).subscribe(page => this.newest.set(page.content));
      this.read<ShowcaseResponse[]>('/showcase/all').pipe(
        finalize(() => this.showcasesLoading.set(false)),
      ).subscribe(items => this.showcases.set(items));
      this.read<SubcategoryResponse[]>('/subcategory/all').pipe(
        switchMap(items => items.length ? forkJoin(items.slice(0, 3).map(item =>
          this.read<Page<ProductCardResponse>>('/product/card', { subcategoryId: item.id, size: 10 }).pipe(
            map(page => page.content),
            defaultIfEmpty([]),
            map(products => ({ key: 'subcategory-' + item.id, title: item.name, filter: { subcategory: item.id }, products })),
          )
        )) : of([])),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe(shelves => this.subcategoryShelves.set(shelves));
    } else if (this.mode === 'catalog') {
      this.read<BrandResponse[]>('/brand/all').subscribe(items => this.brands.set(items));
      this.read<SubcategoryResponse[]>('/subcategory/all').subscribe(items => this.subcategories.set(items));
      this.route.queryParamMap.pipe(
        switchMap(params => this.loadCatalog(params)),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe(page => this.catalog.set(page));
    } else {
      this.route.paramMap.pipe(
        switchMap(params => this.loadProduct(params.get('productId'))),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe(product => {
        this.product.set(product);
        const requestedId = Number(this.route.snapshot.queryParamMap.get('variant'));
        const requested = product.productVariantDetails.find(variant => variant.id === requestedId);
        const firstAvailable = product.productVariantDetails.find(variant => this.canBuy(variant));
        this.selectedVariantId.set(requested?.id ?? firstAvailable?.id ?? product.productVariantDetails[0]?.id ?? null);
      });
    }
  }

  hoverCategoryMenu(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && this.desktopLayout.matches && !this.categoryMenu()) {
      this.categoryMenu.set('hover');
    }
  }

  leaveCategoryMenu(panel: HTMLElement): void {
    if (this.categoryMenu() === 'hover' && !panel.contains(document.activeElement)) {
      this.closeCategoryMenu();
    }
  }

  toggleCategoryMenu(): void {
    if (this.categoryMenu() === 'open') {
      this.closeCategoryMenu();
    } else {
      this.categoryMenu.set('open');
    }
  }

  selectMenuCategory(id: number): void {
    this.menuCategoryId.set(id);
  }

  dismissCategoryMenu(event: Event, menu: HTMLElement): void {
    const destination = event instanceof FocusEvent ? event.relatedTarget : event.target;
    if (this.categoryMenu() && !(destination instanceof Node && menu.contains(destination))) {
      this.closeCategoryMenu();
    }
  }

  escapeCategoryMenu(event: Event, menu: HTMLElement, trigger: HTMLButtonElement): void {
    if (!this.categoryMenu() || event.defaultPrevented) return;
    if (menu.contains(document.activeElement)) trigger.focus();
    this.closeCategoryMenu();
  }

  openCategoryDrawer(dialog: HTMLDialogElement, trigger: HTMLButtonElement): void {
    if (dialog.open || this.desktopLayout.matches) return;
    this.closeCategoryMenu();
    dialog.classList.remove('closing');
    trigger.focus({ preventScroll: true });
    dialog.showModal();
  }

  closeCategoryMenu(dialog?: HTMLDialogElement): void {
    dialog?.close();
    this.categoryMenu.set(null);
    this.menuCategoryId.set(null);
  }

  ngAfterViewInit(): void {
    if (this.route.snapshot.queryParamMap.get('cart') === 'open' && this.cartDialog) {
      this.openCart(this.cartDialog.nativeElement);
      void this.router.navigate([], { relativeTo: this.route, queryParams: { cart: null }, queryParamsHandling: 'merge',
        preserveFragment: true, replaceUrl: true });
    }
  }

  accountLink(cartOpen = false): string | UrlTree {
    return this.signedIn() ? '/profile' : this.signInLink(cartOpen);
  }

  signInLink(cartOpen = false): UrlTree {
    const destination = this.router.parseUrl(this.currentUrl());
    const variant = this.selectedVariantId();
    if (this.mode === 'product' && variant !== null) destination.queryParams['variant'] = variant;
    if (cartOpen) destination.queryParams['cart'] = 'open';
    return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: this.router.serializeUrl(destination) } });
  }

  private read<T>(path: string, params: Record<string, number> = {}) {
    return this.http.get<T>(this.base + path, { params }).pipe(
      catchError(() => EMPTY),
      takeUntilDestroyed(this.destroyRef),
    );
  }

  showcaseLabel(showcase: ShowcaseResponse): string {
    return showcase.caption || showcase.items.map(item => item.name).filter(Boolean).join(', ') || this.words.navbar.products;
  }

  showcaseLink(showcase: ShowcaseResponse): UrlTree {
    const [item] = showcase.items;
    if (showcase.items.length === 1 && item.type === 'PRODUCT') {
      return this.router.createUrlTree(['/product', item.targetId]);
    }
    const queryParams: Record<string, string> = {};
    for (const key of ['brand', 'product', 'category', 'subcategory']) {
      const ids = showcase.items.filter(item => item.type === key.toUpperCase()).map(item => item.targetId);
      if (ids.length) queryParams[key] = ids.join(',');
    }
    return this.router.createUrlTree(['/products'], { queryParams });
  }

  private catalogIds(query: ParamMap, key: string): number[] {
    return [...new Set(query.getAll(key).flatMap(value => value.split(',')).map(Number)
      .filter(id => Number.isSafeInteger(id) && id > 0))];
  }

  private loadCatalog(query: ParamMap) {
    const name = query.get('q')?.trim() ?? '';
    this.searchText.set(name);
    const categories = this.catalogIds(query, 'category');
    this.selectedCategory.set(categories.join(','));
    const subcategories = this.catalogIds(query, 'subcategory');
    this.selectedSubcategory.set(subcategories.join(','));
    this.selectedSort.set(query.get('sort') ?? '');
    const brands = this.catalogIds(query, 'brand');
    const products = this.catalogIds(query, 'product');
    this.selectedBrands.set(brands);
    this.selectedProducts.set(products);
    this.catalogLoading.set(true);
    this.catalogError.set(false);
    this.catalog.set(null);
    const page = Number(query.get('page') ?? 1);
    let params = new HttpParams().set('size', 16).set('page', Number.isSafeInteger(page) && page > 0 ? page - 1 : 0);
    if (name) params = params.set('name', name);
    if (categories.length === 1) params = params.set('categoryId', categories[0]);
    if (categories.length > 1) params = params.set('categoryIds', categories.join(','));
    if (subcategories.length === 1) params = params.set('subcategoryId', subcategories[0]);
    if (subcategories.length > 1) params = params.set('subcategoryIds', subcategories.join(','));
    if (brands.length) params = params.set('brandIds', brands.join(','));
    if (products.length) params = params.set('productIds', products.join(','));
    const sort = query.get('sort');
    if (sort === 'new') params = params.set('productSortType', ProductSortType.NEW);
    if (sort === 'popular') params = params.set('productSortType', ProductSortType.TOP_SELLERS);
    return this.http.get<Page<ProductCardResponse>>(this.base + '/product/card', { params }).pipe(
      catchError(() => { this.catalogError.set(true); return EMPTY; }),
      finalize(() => this.catalogLoading.set(false)),
    );
  }

  private loadProduct(productId: string | null) {
    this.product.set(null);
    this.related.set([]);
    this.selectedVariantId.set(null);
    this.quantity.set(1);
    this.addMessage.set('');
    if (!productId || !/^[1-9][0-9]*$/.test(productId)) return EMPTY;
    this.productLoading.set(true);
    return this.http.get<ProductDetailsResponse>(this.base + '/product/details/' + productId).pipe(
      switchMap(product => this.http.get<Page<ProductCardResponse>>(this.base + '/product/card/related/' + productId, { params: { size: 8 } }).pipe(
        map(page => { this.related.set(page.content.filter(item => item.productId !== product.id)); return product; }),
        catchError(() => of(product)),
      )),
      catchError(() => EMPTY),
      finalize(() => this.productLoading.set(false)),
    );
  }

  search(event: Event, value: string): void {
    event.preventDefault();
    const q = value.trim();
    void this.router.navigate(['/products'], { queryParams: { q: q || null, page: null }, queryParamsHandling: 'merge' });
  }

  openFilters(dialog: HTMLDialogElement): void {
    dialog.classList.remove('closing');
    this.draftCategory.set(this.selectedCategory());
    this.draftSubcategory.set(this.selectedSubcategory());
    this.draftSort.set(this.selectedSort());
    this.draftBrands.set([...this.selectedBrands()]);
    dialog.showModal();
  }

  closeFilters(dialog: HTMLDialogElement): void {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.close();
      return;
    }
    dialog.classList.add('closing');
    dialog.addEventListener('animationend', () => {
      dialog.close();
      dialog.classList.remove('closing');
    }, { once: true });
  }

  applyFilters(dialog: HTMLDialogElement): void {
    void this.router.navigate(['/products'], {
      queryParams: { category: this.draftCategory() || null, subcategory: this.draftSubcategory() || null,
        sort: this.draftSort() || null, brand: this.draftBrands().length ? this.draftBrands() : null, page: null },
      queryParamsHandling: 'merge',
    });
    this.closeFilters(dialog);
  }

  resetDraftFilters(): void {
    this.draftCategory.set('');
    this.draftSubcategory.set('');
    this.draftSort.set('');
    this.draftBrands.set([]);
  }

  toggleBrand(id: number, checked: boolean): void {
    this.draftBrands.update(items => checked ? [...items, id] : items.filter(item => item !== id));
  }

  revealProduct(link: HTMLAnchorElement): void {
    if (link.matches(':focus-visible')) link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  scrollProducts(row: HTMLElement, direction: number): void {
    const distance = row.clientWidth * 0.8 * direction * (this.rtl ? -1 : 1);
    row.scrollBy({ left: distance, behavior: 'smooth' });
  }

  imageUrl(path?: string | null): string {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return this.base + '/' + path.replace(/^\/+/, '');
  }

  showDefaultHeroImage(image: HTMLImageElement): void {
    if (image.getAttribute('src') !== this.defaultHeroImage) this.customHeroFailed.set(true);
  }

  updateHeroColor(image: HTMLImageElement): void {
    this.heroImageRatio.set(image.naturalWidth / image.naturalHeight);
    this.heroColor.set('#d1ecfb');
    this.heroInk.set('#172a35');
    try {
      const canvas = document.createElement('canvas');
      const size = 32;
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0, size, size);
      const pixels = context.getImageData(0, 0, size, size).data;
      const groups = new Map<string, { red: number; green: number; blue: number; count: number }>();
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (x > 1 && x < size - 2 && y > 1 && y < size - 2) continue;
          const index = (y * size + x) * 4;
          if (pixels[index + 3] < 230) continue;
          const [red, green, blue] = pixels.subarray(index, index + 3);
          const key = [red, green, blue].map(channel => Math.round(channel / 32)).join(',');
          const group = groups.get(key) ?? { red: 0, green: 0, blue: 0, count: 0 };
          group.red += red;
          group.green += green;
          group.blue += blue;
          group.count++;
          groups.set(key, group);
        }
      }
      const dominant = [...groups.values()].sort((a, b) => b.count - a.count)[0];
      if (!dominant) return;
      const channels = [dominant.red, dominant.green, dominant.blue].map(sum => Math.round(sum / dominant.count));
      const [red, green, blue] = channels.map(channel => {
        const srgb = channel / 255;
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      });
      this.heroColor.set(`rgb(${channels.join(', ')})`);
      this.heroInk.set(0.2126 * red + 0.7152 * green + 0.0722 * blue >= 0.18 ? '#000' : '#fff');
    } catch {
      // Some image hosts disallow reading pixels. Keep the default palette.
    }
  }

  number(value: number): string {
    return this.numbers.format(value);
  }

  readonly money = rialFormatter(this.language);

  showRelated(): void {
    const section = document.getElementById('related-products');
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start' });
  }

  selectVariant(id: string): void {
    this.selectedVariantId.set(Number(id));
    this.quantity.set(1);
    this.addMessage.set('');
  }

  maxQuantity(variant: ProductVariantDetailsResponse): number {
    const product = this.product();
    const available = product?.stockType === ProductStockType.SHARED
      ? (variant.baseUnitAmount > 0 ? product.stock / variant.baseUnitAmount : 0)
      : variant.stock;
    return Number.isFinite(available) ? Math.max(0, Math.floor(available)) : 0;
  }

  canBuy(variant: ProductVariantDetailsResponse): boolean {
    if (variant.price === null) return false;
    const product = this.product();
    return product?.stockType === ProductStockType.SHARED
      ? variant.baseUnitAmount > 0 && product.stock >= variant.baseUnitAmount
      : variant.stock >= 1;
  }

  openCart(dialog: HTMLDialogElement): void {
    if (dialog.open) return;
    try {
      const previous = sessionStorage.getItem('storefrontNavIndex');
      this.cartPreviousIndex.set(previous !== null && /^[0-3]$/.test(previous) ? Number(previous) : this.navIndex);
      sessionStorage.setItem('storefrontNavIndex', '2');
    } catch { this.cartPreviousIndex.set(this.navIndex); }
    this.cartNavIndex.set(2);
    dialog.classList.remove('closing');
    dialog.showModal();
    this.loadCart();
  }

  private loadCart(): void {
    if (!this.signedIn() || this.cartLoading() || this.cartBusy()) return;
    this.cartIssue.set(null);
    this.cartLoading.set(true);
    this.cartError.set(false);
    this.http.get<CartResponse>(this.base + '/cart/me').pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cartLoading.set(false)),
    ).subscribe({ next: cart => this.cart.set(cart), error: () => this.cartError.set(true) });
  }

  closeCart(dialog: HTMLDialogElement): void {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    try { sessionStorage.setItem('storefrontNavIndex', String(this.navIndex)); } catch { /* Storage is optional. */ }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.cartNavIndex.set(this.navIndex);
    this.closeDrawer(dialog);
  }

  closeDrawer(dialog: HTMLDialogElement): void {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { dialog.close(); return; }
    dialog.classList.add('closing');
    const animations = dialog.getAnimations({ subtree: true });
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (!dialog.classList.contains('closing')) return;
      dialog.close();
      dialog.classList.remove('closing');
    });
  }

  updateCartItem(id: number, quantity?: number): void {
    if (this.cartBusy() || (quantity !== undefined && quantity < 1)) return;
    this.updatingCart.set(true);
    this.cartIssue.set(null);
    const url = this.base + '/cart/item/' + id;
    const request = quantity === undefined
      ? this.http.delete<CartResponse>(url)
      : this.http.put<CartResponse>(url, null, { params: { quantity } });
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.updatingCart.set(false)),
    ).subscribe({
      next: cart => this.cart.set(cart),
      error: error => {
        const words = this.words.cart;
        const stockLimit = error.error?.message === 'Requested quantity is greater than available stock';
        const message = quantity === undefined ? words.removeError : stockLimit ? words.stockLimit : words.updateError;
        this.cartIssue.set({ id, message });
      },
    });
  }

  addToCart(): void {
    if (this.updatingCart() || this.cartLoading()) return;
    const variant = this.selectedVariant();
    if (!this.signedIn() || !variant || !this.canBuy(variant) || this.adding() || this.quantity() < 1 || this.quantity() > this.maxQuantity(variant)) return;
    this.adding.set(true);
    this.addMessage.set('');
    this.http.post<CartResponse>(this.base + '/cart/add', { productVariantId: variant.id, quantity: this.quantity() }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.adding.set(false)),
    ).subscribe({
      next: cart => { this.cart.set(cart); this.addMessage.set(this.words.product.addedToCart); },
      error: () => this.addMessage.set(this.words.product.addToCartFailed),
    });
  }
}
