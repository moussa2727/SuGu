// app/(main)/products/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Menu, Grid, List } from 'lucide-react';
import { ProductGrid } from '@/components/products/ProductGrid';
import { Button } from '@/components/ui/button';
import { ProductFiltersSidebar } from '@/components/products/ProductFiltersSidebar';
import { useProductStore } from '@/stores/product.store';
import { useCategoryStore } from '@/stores/category.store';

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const { products, isLoading, fetchProducts, total } = useProductStore();
  const { categories, fetchCategories } = useCategoryStore();
  const categoriesArray = Array.isArray(categories) ? categories : [];

  // State
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStock') || 'all');
  const [selectedRating, setSelectedRating] = useState(searchParams.get('rating') || 'all');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);

  const hasActiveFilters = searchTerm !== '' || selectedCategory !== 'all' || minPrice !== '' || maxPrice !== '' || inStockOnly !== 'all';

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    const query: any = {
      page: currentPage,
      limit: 12,
      sortBy: sortBy === 'priceDesc' ? 'price' : sortBy,
      order: sortBy === 'priceDesc' ? 'desc' : 'desc',
    };
    if (debouncedSearch) query.search = debouncedSearch;
    if (selectedCategory !== 'all') query.categoryId = selectedCategory;
    if (minPrice) query.minPrice = parseFloat(minPrice);
    if (maxPrice) query.maxPrice = parseFloat(maxPrice);
    fetchProducts(query);
  }, [currentPage, debouncedSearch, selectedCategory, minPrice, maxPrice, sortBy, fetchProducts]);

  const updateURL = useCallback(() => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStockOnly !== 'all') params.set('inStock', inStockOnly);
    if (selectedRating !== 'all') params.set('rating', selectedRating);
    if (sortBy !== 'createdAt') params.set('sortBy', sortBy);
    router.push(`/products${params.toString() ? `?${params}` : ''}`, { scroll: false });
  }, [router, searchTerm, selectedCategory, minPrice, maxPrice, inStockOnly, selectedRating, sortBy]);

  useEffect(() => {
    const t = setTimeout(updateURL, 300);
    return () => clearTimeout(t);
  }, [updateURL]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedCategory, minPrice, maxPrice, inStockOnly, selectedRating, sortBy]);

  const handleReset = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly('all');
    setSelectedRating('all');
    setSortBy('createdAt');
    setCurrentPage(1);
    router.push('/products', { scroll: false });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header mobile */}
      <div className="lg:hidden sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSidebarOpen(true)}
          className="gap-2"
        >
          <Menu className="h-4 w-4" />
          Filtres
          {hasActiveFilters && (
            <span className="ml-1 px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
              Actif
            </span>
          )}
        </Button>
        
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            className="h-8 px-2"
            onClick={() => setViewMode('grid')}
          >
            <Grid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            className="h-8 px-2"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Layout à 2 colonnes */}
      <div className="flex min-h-[calc(100vh-57px)] lg:min-h-screen">
        {/* Sidebar */}
        <ProductFiltersSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          categories={categoriesArray}
          minPrice={minPrice}
          maxPrice={maxPrice}
          onPriceChange={(min, max) => {
            setMinPrice(min);
            setMaxPrice(max);
          }}
          inStockOnly={inStockOnly}
          onStockChange={setInStockOnly}
          selectedRating={selectedRating}
          onRatingChange={setSelectedRating}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onReset={handleReset}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Contenu principal */}
        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
          {/* Barre d'outils desktop */}
          <div className="hidden lg:flex items-center justify-between mb-6">
            <p className="text-sm text-gray-500">
              {total} résultat{total !== 1 ? 's' : ''}
            </p>
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                className="h-8 px-2"
                onClick={() => setViewMode('grid')}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                className="h-8 px-2"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Compteur mobile */}
          <div className="lg:hidden text-sm text-gray-500 mb-3">
            {total} résultat{total !== 1 ? 's' : ''}
          </div>

          {/* Grille produits */}
          <ProductGrid
            products={products}
            columns={viewMode === 'grid' ? 4 : 1}
            loading={isLoading}
            emptyMessage="Aucun produit ne correspond à vos critères"
          />

          {/* Pagination */}
          {Math.ceil(total / 12) > 1 && (
            <div className="flex justify-center mt-8 pb-8">
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                >
                  Précédent
                </Button>
                <span className="px-3 py-1 text-sm text-gray-600">
                  {currentPage} / {Math.ceil(total / 12)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= Math.ceil(total / 12)}
                  onClick={() => setCurrentPage(p => p + 1)}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}