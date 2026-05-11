// components/products/ProductFiltersSidebar.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import {
  SlidersHorizontal,
  X,
  ChevronDown,
  Search,
  Tag,
  Package,
  Star,
  ArrowUpDown,
  RotateCcw,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Palette tokens ────────────────────────────────────────────────────────────
// Bleu très léger : #EFF6FF (blue-50) / #DBEAFE (blue-100) / #3B82F6 (blue-500)
// Rouge très très léger : #FFF5F5 / #FEE2E2 (red-100) / #EF4444 (red-500) à 40% opacité
// Blanc dominant

interface ProductFiltersSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  categories: Array<{ id: string; name: string }>;
  minPrice: string;
  maxPrice: string;
  onPriceChange: (min: string, max: string) => void;
  inStockOnly: string;
  onStockChange: (value: string) => void;
  selectedRating: string;
  onRatingChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  activeFilterCount?: number;
}

// ── Composant Section repliable ───────────────────────────────────────────────
function FilterSection({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
  badge,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-blue-50 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full py-3 px-4 group hover:bg-blue-50/60 transition-colors duration-150"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex items-center justify-center w-6 h-6 rounded-md bg-blue-50 text-blue-500 group-hover:bg-blue-100 transition-colors">
            <Icon size={13} strokeWidth={2.5} />
          </span>
          <span className="text-[13px] font-semibold text-slate-700 tracking-tight">
            {title}
          </span>
          {badge && (
            <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-600 text-[10px] font-bold">
              {badge}
            </span>
          )}
        </div>
        <ChevronDown
          size={14}
          className={cn(
            'text-slate-400 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      <div
        className={cn(
          'overflow-hidden transition-all duration-200',
          open ? 'max-h-125 opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="px-4 pb-4 pt-1 space-y-1.5">{children}</div>
      </div>
    </div>
  );
}

// ── Radio pill ────────────────────────────────────────────────────────────────
function RadioPill({
  label,
  value,
  current,
  onChange,
  accent = 'blue',
}: {
  label: string;
  value: string;
  current: string;
  onChange: (v: string) => void;
  accent?: 'blue' | 'red';
}) {
  const selected = current === value;
  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      className={cn(
        'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-150',
        selected
          ? accent === 'blue'
            ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
            : 'bg-red-50 text-red-600 ring-1 ring-red-200'
          : 'text-slate-600 hover:bg-slate-50'
      )}
    >
      {selected ? (
        <CheckCircle2
          size={14}
          className={accent === 'blue' ? 'text-blue-500' : 'text-red-400'}
          strokeWidth={2.5}
        />
      ) : (
        <Circle size={14} className="text-slate-300" strokeWidth={2} />
      )}
      {label}
    </button>
  );
}

// ── Stars ─────────────────────────────────────────────────────────────────────
function StarRating({ count, filled }: { count: number; filled: number }) {
  return (
    <span className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={11}
          className={i < filled ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}
        />
      ))}
      {count < 5 && (
        <span className="text-[10px] text-slate-400 ml-0.5">+</span>
      )}
    </span>
  );
}

// ── Composant principal ───────────────────────────────────────────────────────
export function ProductFiltersSidebar({
  isOpen,
  onClose,
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories,
  minPrice,
  maxPrice,
  onPriceChange,
  inStockOnly,
  onStockChange,
  selectedRating,
  onRatingChange,
  sortBy,
  onSortChange,
  onReset,
  hasActiveFilters,
  activeFilterCount,
}: ProductFiltersSidebarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus sur l'input quand le sidebar s'ouvre sur mobile
  useEffect(() => {
    if (isOpen && window.innerWidth < 1024) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const SORT_OPTIONS = [
    { value: 'createdAt', label: 'Plus récents' },
    { value: 'price', label: 'Prix croissant' },
    { value: 'priceDesc', label: 'Prix décroissant' },
    { value: 'averageRating', label: 'Meilleures notes' },
    { value: 'name', label: 'Nom A → Z' },
  ];

  const RATING_OPTIONS = [
    { value: 'all', label: 'Toutes les notes', stars: 0 },
    { value: '5', label: 'Excellent', stars: 5 },
    { value: '4', label: 'Très bien', stars: 4 },
    { value: '3', label: 'Bien', stars: 3 },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-blue-50 bg-white sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-500 text-white">
            <SlidersHorizontal size={14} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-[13px] font-bold text-slate-800 leading-tight">Filtres</p>
            {hasActiveFilters && (
              <p className="text-[10px] text-blue-500 font-medium leading-tight">
                {activeFilterCount ?? '•'} filtre{(activeFilterCount ?? 1) > 1 ? 's' : ''} actif{(activeFilterCount ?? 1) > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-red-500 bg-red-50 hover:bg-red-100 transition-colors"
            >
              <RotateCcw size={11} strokeWidth={2.5} />
              Réinitialiser
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Fermer les filtres"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* ── Recherche ── */}
      <div className="px-4 py-3 border-b border-blue-50">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            ref={inputRef}
            type="search"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher un produit…"
            className={cn(
              'w-full pl-9 pr-3 py-2.5 text-[13px] rounded-xl',
              'bg-slate-50 border border-slate-200',
              'placeholder-slate-400 text-slate-700',
              'hover:border-blue-600 focus:outline-none focus:ring-0 focus:border-blue-300 focus:bg-white',
              'transition-all duration-150'
            )}
          />
         
        </div>
      </div>

      {/* ── Sections scrollables ── */}
      <div className="flex-1 overflow-y-auto overscroll-contain">

        {/* Trier par */}
        <FilterSection title="Trier par" icon={ArrowUpDown}>
          <div className="space-y-0.5">
            {SORT_OPTIONS.map((opt) => (
              <RadioPill
                key={opt.value}
                label={opt.label}
                value={opt.value}
                current={sortBy}
                onChange={onSortChange}
              />
            ))}
          </div>
        </FilterSection>

        {/* Catégories */}
        <FilterSection
          title="Catégorie"
          icon={Tag}
          badge={selectedCategory !== 'all' ? '1' : undefined}
        >
          <div className="space-y-0.5">
            <RadioPill
              label="Toutes les catégories"
              value="all"
              current={selectedCategory}
              onChange={onCategoryChange}
            />
            {categories.map((cat) => (
              <RadioPill
                key={cat.id}
                label={cat.name}
                value={cat.id}
                current={selectedCategory}
                onChange={onCategoryChange}
              />
            ))}
          </div>
        </FilterSection>

        {/* Prix */}
        <FilterSection
          title="Fourchette de prix"
          icon={({ size, strokeWidth }: { size?: number; strokeWidth?: number }) => (
            <svg width={size ?? 13} height={size ?? 13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth ?? 2.5} strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          )}
          badge={(minPrice || maxPrice) ? '1' : undefined}
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide mb-1 block">
                  Min (FCFA)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => onPriceChange(e.target.value, maxPrice)}
                  min="0"
                  className={cn(
                    'w-full px-3 py-2 text-[12.5px] rounded-lg',
                    'bg-slate-50 border border-slate-200',
                    'placeholder-slate-300 text-slate-700',
                    'focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300 focus:bg-white',
                    'transition-all duration-150 [appearance:textfield]',
                    '[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                  )}
                />
              </div>
              <div className="mt-4 w-4 h-px bg-slate-300 shrink-0" />
              <div className="flex-1">
                <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide mb-1 block">
                  Max (FCFA)
                </label>
                <input
                  type="number"
                  placeholder="∞"
                  value={maxPrice}
                  onChange={(e) => onPriceChange(minPrice, e.target.value)}
                  min="0"
                  className={cn(
                    'w-full px-3 py-2 text-[12.5px] rounded-lg',
                    'bg-slate-50 border border-slate-200',
                    'placeholder-slate-300 text-slate-700',
                    'focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300 focus:bg-white',
                    'transition-all duration-150 [appearance:textfield]',
                    '[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                  )}
                />
              </div>
            </div>
            {(minPrice || maxPrice) && (
              <button
                type="button"
                onClick={() => onPriceChange('', '')}
                className="text-[11px] text-red-400 hover:text-red-500 flex items-center gap-1"
              >
                <X size={10} /> Effacer le prix
              </button>
            )}
          </div>
        </FilterSection>

        {/* Disponibilité */}
        <FilterSection
          title="Disponibilité"
          icon={Package}
          badge={inStockOnly !== 'all' ? '1' : undefined}
        >
          <div className="space-y-0.5">
            <RadioPill
              label="Tous les produits"
              value="all"
              current={inStockOnly}
              onChange={onStockChange}
            />
            <RadioPill
              label="En stock uniquement"
              value="inStock"
              current={inStockOnly}
              onChange={onStockChange}
              accent="blue"
            />
          </div>
        </FilterSection>

        {/* Note */}
        <FilterSection
          title="Note minimum"
          icon={Star}
          badge={selectedRating !== 'all' ? '1' : undefined}
        >
          <div className="space-y-0.5">
            {RATING_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onRatingChange(opt.value)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-150',
                  selectedRating === opt.value
                    ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                    : 'text-slate-600 hover:bg-slate-50'
                )}
              >
                <div className="flex items-center gap-2.5">
                  {selectedRating === opt.value ? (
                    <CheckCircle2 size={14} className="text-blue-500" strokeWidth={2.5} />
                  ) : (
                    <Circle size={14} className="text-slate-300" strokeWidth={2} />
                  )}
                  {opt.label}
                </div>
                {opt.stars > 0 && (
                  <StarRating count={opt.stars} filled={opt.stars} />
                )}
              </button>
            ))}
          </div>
        </FilterSection>
      </div>

      {/* ── Footer avec compteur de résultats ── */}
      <div className="border-t border-blue-50 px-4 py-3 bg-white sticky bottom-0">
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-slate-400">
            {hasActiveFilters ? 'Filtres appliqués' : 'Aucun filtre actif'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] font-semibold text-red-500 hover:text-red-600 flex items-center gap-1 transition-colors"
            >
              <RotateCcw size={11} strokeWidth={2.5} />
              Tout effacer
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* ── Overlay mobile ─────────────────────────────────────────────────── */}
      <div
        className={cn(
          'fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40 lg:hidden',
          'transition-opacity duration-300',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* ── Sidebar mobile (drawer) ─────────────────────────────────────────── */}
      <div
        className={cn(
          'fixed top-0 left-0 h-full w-70 z-50 lg:hidden',
          'shadow-2xl shadow-slate-900/20',
          'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Filtres produits"
      >
        {sidebarContent}
      </div>

      {/* ── Sidebar desktop (fixed, hors du flux) ──────────────────────────── */}
      {/* Largeur fixe 260px — le layout.tsx doit réserver ml-[260px] sur lg */}
      <div className="hidden lg:block fixed top-0 left-0 h-screen w-65 border-r border-blue-50 z-30 overflow-hidden">
        {sidebarContent}
      </div>
    </>
  );
}

export default ProductFiltersSidebar;