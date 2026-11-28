import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Product, ProductCategory } from '../../../shared/models/product.model';
import { ProductCard } from '../../../shared/components/product-card/product-card';
import { UiButton } from '../../../shared/components/ui-button/ui-button';
import { CatalogService } from '../services/catalog.service';

type SortOption = 'recommended' | 'newest' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';
type FilterGroup = 'flowerTypes' | 'colors' | 'sizes' | 'occasions';
type FilterSection = 'categories' | 'occasions' | 'colors' | 'flowers' | 'sizes' | 'availability' | 'price';

@Component({
  selector: 'app-catalogo-page',
  imports: [ProductCard, RouterLink, UiButton],
  template: `
    <div class="catalog-page">
      <nav class="breadcrumbs" aria-label="Ruta de navegación">
        <a routerLink="/">Inicio</a>
        <span aria-hidden="true">/</span>
        <span>Catálogo</span>
        @if (selectedCategoryName()) {
          <span aria-hidden="true">/</span>
          <strong>{{ selectedCategoryName() }}</strong>
        }
      </nav>

      <header class="catalog-heading">
        <div>
          <p class="eyebrow">Flores frescas para cada ocasión</p>
          <h1>{{ selectedCategoryName() || 'Catálogo' }}</h1>
          <p>Encuentra el arreglo ideal para compartir un momento especial.</p>
        </div>

        <div class="toolbar-controls">
          <div class="view-switcher">
            <span>Vista:</span>
            <button
              type="button"
              class="view-btn"
              [class.active]="gridColumns() === 3"
              (click)="gridColumns.set(3)"
              aria-label="Vista de 3 columnas"
              title="Vista de 3 columnas"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="3" width="3" height="10" rx="0.8" stroke="currentColor" stroke-width="1.4"/>
                <rect x="6.5" y="3" width="3" height="10" rx="0.8" stroke="currentColor" stroke-width="1.4"/>
                <rect x="11" y="3" width="3" height="10" rx="0.8" stroke="currentColor" stroke-width="1.4"/>
              </svg>
            </button>
            <button
              type="button"
              class="view-btn"
              [class.active]="gridColumns() === 2"
              (click)="gridColumns.set(2)"
              aria-label="Vista amplia de 2 columnas"
              title="Vista amplia de 2 columnas"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2.5" y="3" width="4.5" height="10" rx="0.8" stroke="currentColor" stroke-width="1.4"/>
                <rect x="9" y="3" width="4.5" height="10" rx="0.8" stroke="currentColor" stroke-width="1.4"/>
              </svg>
            </button>
          </div>

          <div class="sort-dropdown">
            <button
              type="button"
              class="sort-trigger"
              (click)="toggleSortMenu()"
              [attr.aria-expanded]="sortMenuOpen()"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m3 8 4-4 4 4"/><path d="M7 4v16"/><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/>
              </svg>
              <span>Ordenar</span>
            </button>

            @if (sortMenuOpen()) {
              <div class="sort-menu" role="menu">
                @for (option of sortOptions; track option.value) {
                  <button
                    type="button"
                    class="sort-option"
                    [class.active]="sortBy() === option.value"
                    (click)="selectSort(option.value)"
                    role="menuitem"
                  >
                    <span>{{ option.label }}</span>
                    @if (sortBy() === option.value) {
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    }
                  </button>
                }
              </div>
            }
          </div>
        </div>
      </header>

      @if (isLoading()) {
        <p class="state-message" role="status">Cargando catálogo...</p>
      } @else if (loadError()) {
        <div class="state-message state-message--error" role="alert">
          <p>{{ loadError() }}</p>
          <app-ui-button variant="outline" (click)="loadCatalog()">Volver a intentar</app-ui-button>
        </div>
      } @else {
        <div class="catalog-layout">
          <aside class="filters" aria-label="Filtros del catálogo">
            <div class="filter-title">
              <h2>Filtros</h2>
              @if (activeFilterCount() > 0) {
                <button type="button" class="text-button" (click)="clearFilters()">Limpiar</button>
              }
            </div>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('categories')" [attr.aria-expanded]="openSections().categories">
                <span>Categoría</span>
                <svg class="chevron" [class.rotated]="openSections().categories" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().categories) {
                <div class="accordion-body">
                  <button type="button" class="category-option" [class.category-option--selected]="!categoryId()" (click)="selectCategory('')">
                    <span>Todas</span>
                    <span>{{ products().length }}</span>
                  </button>
                  @for (category of categories(); track category.id) {
                    <button type="button" class="category-option" [class.category-option--selected]="categoryId() === category.id" (click)="selectCategory(category.id)">
                      <span>{{ category.name }}</span>
                      <span>{{ countByCategory(category.id) }}</span>
                    </button>
                  }
                </div>
              }
            </section>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('occasions')" [attr.aria-expanded]="openSections().occasions">
                <span>Ocasiones</span>
                <svg class="chevron" [class.rotated]="openSections().occasions" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().occasions) {
                <div class="accordion-body">
                  @for (occasion of availableOccasions(); track occasion) {
                    <label class="check-option">
                      <input type="checkbox" [checked]="occasionsSelected().includes(occasion)" (change)="toggleFilter('occasions', occasion)" />
                      <span>{{ occasion }}</span>
                    </label>
                  } @empty {
                    <p class="filter-note">No hay ocasiones registradas.</p>
                  }
                </div>
              }
            </section>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('colors')" [attr.aria-expanded]="openSections().colors">
                <span>Color</span>
                <svg class="chevron" [class.rotated]="openSections().colors" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().colors) {
                <div class="accordion-body">
                  @for (color of availableColors(); track color) {
                    <label class="check-option">
                      <input type="checkbox" [checked]="colorsSelected().includes(color)" (change)="toggleFilter('colors', color)" />
                      <span>{{ color }}</span>
                    </label>
                  } @empty {
                    <p class="filter-note">No hay colores registrados.</p>
                  }
                </div>
              }
            </section>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('flowers')" [attr.aria-expanded]="openSections().flowers">
                <span>Tipo de flor</span>
                <svg class="chevron" [class.rotated]="openSections().flowers" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().flowers) {
                <div class="accordion-body">
                  <input class="flower-search" type="search" placeholder="Buscar flor..." aria-label="Buscar por tipo de flor" [value]="flowerSearch()" (input)="setFlowerSearch($event)" />
                  @for (flower of flowerTypes; track flower) {
                    <label class="check-option">
                      <input type="checkbox" [checked]="flowerTypesSelected().includes(flower)" (change)="toggleFilter('flowerTypes', flower)" />
                      <span>{{ flower }}</span>
                    </label>
                  }
                </div>
              }
            </section>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('sizes')" [attr.aria-expanded]="openSections().sizes">
                <span>Tamaño</span>
                <svg class="chevron" [class.rotated]="openSections().sizes" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().sizes) {
                <div class="accordion-body">
                  @for (size of availableSizes(); track size) {
                    <label class="check-option">
                      <input type="checkbox" [checked]="sizesSelected().includes(size)" (change)="toggleFilter('sizes', size)" />
                      <span>{{ size }}</span>
                    </label>
                  } @empty {
                    <p class="filter-note">No hay tamaños registrados.</p>
                  }
                </div>
              }
            </section>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('availability')" [attr.aria-expanded]="openSections().availability">
                <span>Disponibilidad</span>
                <svg class="chevron" [class.rotated]="openSections().availability" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().availability) {
                <div class="accordion-body">
                  <label class="check-option">
                    <input type="checkbox" [checked]="availableOnly()" (change)="setAvailabilityFilter($event)" />
                    <span>Solo productos disponibles</span>
                  </label>
                  <label class="check-option">
                    <input type="checkbox" [checked]="campaignOnly()" (change)="setCampaignFilter($event)" />
                    <span>En campaña o con descuento</span>
                  </label>
                </div>
              }
            </section>

            <section class="filter-accordion">
              <button type="button" class="accordion-header" (click)="toggleSection('price')" [attr.aria-expanded]="openSections().price">
                <span>Rangos de precio</span>
                <svg class="chevron" [class.rotated]="openSections().price" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              @if (openSections().price) {
                <div class="accordion-body price-filter">
                  <div class="price-inputs">
                    <label>
                      <span>Mínimo</span>
                      <input type="number" min="0" [value]="minPrice()" (input)="setMinPrice($event)" />
                    </label>
                    <label>
                      <span>Máximo</span>
                      <input type="number" min="0" [value]="maxPrice()" (input)="setMaxPrice($event)" />
                    </label>
                  </div>
                  <app-ui-button variant="outline" (click)="applyPriceRange()">Aplicar</app-ui-button>
                </div>
              }
            </section>
          </aside>

          <section class="results" aria-labelledby="results-title">
            <div class="results-toolbar">
              <p id="results-title">
                Mostrando {{ pageStart() }}–{{ pageEnd() }} de {{ filteredProducts().length }} productos
              </p>
              @if (activeFilterCount() > 0) {
                <button type="button" class="text-button" (click)="clearFilters()">
                  Limpiar filtros ({{ activeFilterCount() }})
                </button>
              }
            </div>

            @if (pagedProducts().length > 0) {
              <div class="product-grid" [class.product-grid--two-cols]="gridColumns() === 2">
                @for (product of pagedProducts(); track product.id) {
                  <app-product-card [product]="product" [modoPaginaDetalle]="true" [horizontal]="gridColumns() === 2" (add)="addToCart($event)"/>
                }
              </div>

              @if (totalPages() > 1) {
                <nav class="pagination" aria-label="Paginación del catálogo">
                  <button
                    type="button"
                    aria-label="Página anterior"
                    [disabled]="currentPage() === 1"
                    (click)="goToPage(currentPage() - 1)"
                  >
                    ‹
                  </button>
                  @for (page of pageNumbers(); track page) {
                    <button
                      type="button"
                      [attr.aria-current]="currentPage() === page ? 'page' : null"
                      [class.pagination-current]="currentPage() === page"
                      (click)="goToPage(page)"
                    >
                      {{ page }}
                    </button>
                  }
                  <button
                    type="button"
                    aria-label="Página siguiente"
                    [disabled]="currentPage() === totalPages()"
                    (click)="goToPage(currentPage() + 1)"
                  >
                    ›
                  </button>
                </nav>
              }
            } @else {
              <div class="empty-state">
                <span aria-hidden="true">✿</span>
                <h2>No encontramos productos</h2>
                <p>Prueba cambiando los filtros para ver otros arreglos.</p>
                <app-ui-button variant="outline" (click)="clearFilters()">Limpiar filtros</app-ui-button>
              </div>
            }
            <p class="cart-message" aria-live="polite">{{ cartMessage() }}</p>
          </section>
        </div>
      }
    </div>
  `,
  styleUrl: './catalogo.page.scss',
})

export class CatalogoPage implements OnInit {
  protected readonly catalogService = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);

  protected readonly categories = signal<ProductCategory[]>([]);
  protected readonly products = signal<Product[]>([]);
  protected readonly catalogColors = signal<string[]>([]);
  protected readonly catalogOccasions = signal<string[]>([]);
  private readonly campaignProductIds = signal<ReadonlySet<string>>(new Set());
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal('');
  protected readonly categoryId = signal('');
  protected readonly flowerSearch = signal('');
  protected readonly flowerTypesSelected = signal<string[]>([]);
  protected readonly colorsSelected = signal<string[]>([]);
  protected readonly sizesSelected = signal<string[]>([]);
  protected readonly occasionsSelected = signal<string[]>([]);
  protected readonly availableOnly = signal(false);
  protected readonly campaignOnly = signal(false);
  protected readonly minPrice = signal(0);
  protected readonly maxPrice = signal(1000);
  protected readonly sortBy = signal<SortOption>('recommended');
  protected readonly currentPage = signal(1);
  protected readonly cartMessage = signal('');
  protected readonly flowerTypes = ['Rosas', 'Girasoles', 'Tulipanes', 'Orquídeas'];
  private readonly pageSize = 9;

  protected readonly gridColumns = signal<2 | 3>(3);
  protected readonly sortMenuOpen = signal(false);
  protected readonly sortOptions: { value: SortOption; label: string }[] = [
    { value: 'recommended', label: 'Recomendado' },
    { value: 'newest', label: 'Más recientes' },
    { value: 'price-asc', label: 'Menor a mayor precio' },
    { value: 'price-desc', label: 'Mayor a menor precio' },
    { value: 'name-asc', label: 'A - Z' },
    { value: 'name-desc', label: 'Z - A' },
  ];
  protected readonly openSections = signal<Record<FilterSection, boolean>>({
    categories: true,
    occasions: false,
    colors: false,
    flowers: false,
    sizes: false,
    availability: false,
    price: false,
  });

  protected readonly selectedCategoryName = computed(
    () => this.categories().find((category) => category.id === this.categoryId())?.name ?? '',
  );
  protected readonly availableColors = computed(() =>
    this.uniqueValues([
      ...this.catalogColors(),
      ...this.products().map((product) => product.color),
    ]),
  );

  protected readonly availableSizes = computed(() =>
    this.uniqueValues(this.products().map((product) => product.size)),
  );
  protected readonly availableOccasions = computed(() =>
    this.uniqueValues([
      ...this.catalogOccasions(),
      ...this.products().flatMap((product) =>
        product.occasion.split(/[,;|]/).map((value) => value.trim()),
      ),
    ]),
  );
  protected readonly filteredProducts = computed(() => {
    const search = normalize(this.flowerSearch());
    const campaignIds = this.campaignProductIds();
    let result = this.products().filter((product) => {
      const flowerName = normalize(`${product.name} ${product.category}`);
      const occasionValues = product.occasion
        .split(/[,;|]/)
        .map((value) => value.trim().toLocaleLowerCase('es'));
      const campaignMatch = campaignIds.has(product.id) || (product.descuentoPorcentaje ?? 0) > 0;

      return (
        (!this.categoryId() || product.categoryId === this.categoryId()) &&
        (!search || flowerName.includes(search)) &&
        (!this.flowerTypesSelected().length ||
          this.flowerTypesSelected().some((flower) => flowerName.includes(singular(normalize(flower))))) &&
        (!this.colorsSelected().length || this.colorsSelected().includes(product.color)) &&
        (!this.sizesSelected().length || this.sizesSelected().includes(product.size)) &&
        (!this.occasionsSelected().length ||
          this.occasionsSelected().some((occasion) =>
            occasionValues.includes(occasion.toLocaleLowerCase('es')),
          )) &&
        (!this.availableOnly() || product.available) &&
        (!this.campaignOnly() || campaignMatch) &&
        product.price >= this.minPrice() &&
        product.price <= this.maxPrice()
      );
    });

    switch (this.sortBy()) {
      case 'recommended':
        result = [...result].sort(
          (a, b) => Number(Boolean(b.destacado)) - Number(Boolean(a.destacado)) || byNewest(a, b),
        );
        break;
      case 'newest':
        result = [...result].sort(byNewest);
        break;
      case 'price-asc':
        result = [...result].sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result = [...result].sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        result = [...result].sort((a, b) => a.name.localeCompare(b.name, 'es'));
        break;
      case 'name-desc':
        result = [...result].sort((a, b) => b.name.localeCompare(a.name, 'es'));
        break;
    }

    return result;
  });
  protected readonly totalPages = computed(() =>
    Math.ceil(this.filteredProducts().length / this.pageSize),
  );
  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );
  protected readonly pagedProducts = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredProducts().slice(start, start + this.pageSize);
  });
  protected readonly pageStart = computed(() =>
    this.filteredProducts().length ? (this.currentPage() - 1) * this.pageSize + 1 : 0,
  );
  protected readonly pageEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.filteredProducts().length),
  );
  protected readonly activeFilterCount = computed(
    () =>
      Number(Boolean(this.categoryId())) +
      this.flowerTypesSelected().length +
      this.colorsSelected().length +
      this.sizesSelected().length +
      this.occasionsSelected().length +
      Number(this.availableOnly()) +
      Number(this.campaignOnly()) +
      Number(this.minPrice() > 0 || this.maxPrice() < 1000),
  );

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const requestedCategory = params.get('categoria') ?? '';
      const category = this.categories().find(
        (item) =>
          item.id === requestedCategory ||
          item.name.toLocaleLowerCase('es') === requestedCategory.toLocaleLowerCase('es'),
      );
      this.categoryId.set(category?.id ?? '');
      this.occasionsSelected.set(params.get('ocasion') ? [params.get('ocasion')!] : []);
      this.currentPage.set(1);
    });
    this.loadCatalog();
  }

  protected loadCatalog(): void {
    this.isLoading.set(true);
    this.loadError.set('');
    forkJoin({
      catalog: this.catalogService.getCatalog(),
      colors: this.catalogService.getColors(),
      occasions: this.catalogService.getOccasions(),
      campaigns: this.catalogService.getActiveCampaigns(),
    }).subscribe({
      next: ({ catalog, colors, occasions, campaigns }) => {
        this.campaignProductIds.set(new Set(campaigns.flatMap((campaign) => campaign.productoIds)));
        this.categories.set(catalog.categories);
        this.products.set(catalog.products);
        this.catalogColors.set(colors.map((c) => c.nombre));
        this.catalogOccasions.set(occasions.map((o) => o.nombre));
        const requestedCategory = this.route.snapshot.queryParamMap.get('categoria') ?? '';
        const category = catalog.categories.find(
          (item) =>
            item.id === requestedCategory ||
            item.name.toLocaleLowerCase('es') === requestedCategory.toLocaleLowerCase('es'),
        );
        this.categoryId.set(category?.id ?? '');
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set('No se pudo cargar el catálogo. Verifica la conexión con el backend.');
        this.isLoading.set(false);
      },
    });
  }

  protected countByCategory(categoryId: string): number {
    return this.products().filter((product) => product.categoryId === categoryId).length;
  }

  protected selectCategory(categoryId: string): void {
    this.categoryId.set(categoryId);
    this.currentPage.set(1);
  }

  protected toggleFilter(group: FilterGroup, value: string): void {
    const selected = this[`${group}Selected` as const];
    selected.update((values) =>
      values.includes(value) ? values.filter((item) => item !== value) : [...values, value],
    );
    this.currentPage.set(1);
  }

  protected setFlowerSearch(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.flowerSearch.set(target.value);
      this.currentPage.set(1);
    }
  }

  protected setMinPrice(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.minPrice.set(Math.max(0, Number(target.value) || 0));
      this.currentPage.set(1);
    }
  }

  protected setMaxPrice(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.maxPrice.set(Math.max(0, Number(target.value) || 0));
      this.currentPage.set(1);
    }
  }

  protected setAvailabilityFilter(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.availableOnly.set(target.checked);
      this.currentPage.set(1);
    }
  }

  protected setCampaignFilter(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.campaignOnly.set(target.checked);
      this.currentPage.set(1);
    }
  }

  protected toggleSortMenu(): void {
    this.sortMenuOpen.update((open) => !open);
  }

  protected selectSort(option: SortOption): void {
    this.sortBy.set(option);
    this.sortMenuOpen.set(false);
    this.currentPage.set(1);
  }

  protected toggleSection(section: FilterSection): void {
    this.openSections.update((state) => ({
      ...state,
      [section]: !state[section],
    }));
  }

  protected applyPriceRange(): void {
    if (this.maxPrice() < this.minPrice()) {
      this.maxPrice.set(this.minPrice());
    }
    this.currentPage.set(1);
  }

  protected clearFilters(): void {
    this.categoryId.set('');
    this.flowerSearch.set('');
    this.flowerTypesSelected.set([]);
    this.colorsSelected.set([]);
    this.sizesSelected.set([]);
    this.occasionsSelected.set([]);
    this.availableOnly.set(false);
    this.campaignOnly.set(false);
    this.minPrice.set(0);
    this.maxPrice.set(1000);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  protected addToCart(product: Product): void {
    this.cartMessage.set(
      product.available
        ? `${product.name} se añadió al carrito.`
        : `${product.name} no está disponible.`,
    );
  }

  private uniqueValues(values: string[]): string[] {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'es'),
    );
  }
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function singular(value: string): string {
  return value.endsWith('es') && value.length > 4
    ? value.slice(0, -2)
    : value.endsWith('s')
      ? value.slice(0, -1)
      : value;
}

function byNewest(a: Product, b: Product): number {
  return (b.fechaCreacion ?? '').localeCompare(a.fechaCreacion ?? '');
}
