'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Grid,
  List,
  ChevronDown,
  Star,
  Package,
  Filter,
  X,
} from 'lucide-react';
import { ProductGrid } from '@/src/components/products/ProductGrid';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useCategories } from '@/src/hooks/useCategories';
import { useDebounce } from '@/src/hooks/useDebounce';
import { useFavorites } from '@/src/hooks/useFavorites';
import { useProducts } from '@/src/hooks/useProducts';
import { cn } from '@/src/lib/utils';
import { ProductResponse } from '@/src/types/products.types';

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { products, total, page, totalPages, isLoading, fetchProducts } =
    useProducts();
  const { categories, fetchCategories } = useCategories();
  const { favorites, toggleFavorite } = useFavorites();

  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'all';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialRating = searchParams.get('rating') || 'all';
  const initialStock = searchParams.get('inStock') || 'all';
  const initialSortBy = searchParams.get('sortBy') || 'createdAt';
  const initialSortOrder = (searchParams.get('sortOrder') || 'desc') as
    | 'asc'
    | 'desc';

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [selectedRating, setSelectedRating] = useState(initialRating);
  const [inStockOnly, setInStockOnly] = useState(initialStock);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [sortOrder, setSortOrder] = useState(initialSortOrder);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 300);

  const updateURL = useCallback(() => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (selectedRating !== 'all') params.set('rating', selectedRating);
    if (inStockOnly !== 'all') params.set('inStock', inStockOnly);
    if (sortBy !== 'createdAt') params.set('sortBy', sortBy);
    if (sortOrder !== 'desc') params.set('sortOrder', sortOrder);
    const queryString = params.toString();
    router.push(queryString ? `/products?${queryString}` : '/products', {
      scroll: false,
    });
  }, [
    router,
    searchTerm,
    selectedCategory,
    minPrice,
    maxPrice,
    selectedRating,
    inStockOnly,
    sortBy,
    sortOrder,
  ]);

  const fetchFilteredProducts = useCallback(() => {
    const query: any = { page: currentPage, limit: 12, sortBy, sortOrder };
    if (debouncedSearch) query.search = debouncedSearch;
    if (selectedCategory !== 'all') query.categoryId = selectedCategory;
    if (minPrice) query.minPrice = parseFloat(minPrice);
    if (maxPrice) query.maxPrice = parseFloat(maxPrice);
    if (selectedRating !== 'all') query.minRating = parseInt(selectedRating);
    if (inStockOnly === 'inStock') query.inStock = true;
    fetchProducts(query);
  }, [
    currentPage,
    debouncedSearch,
    selectedCategory,
    minPrice,
    maxPrice,
    selectedRating,
    inStockOnly,
    sortBy,
    sortOrder,
    fetchProducts,
  ]);

  useEffect(() => {
    fetchCategories({ page: 1, limit: 100 });
  }, [fetchCategories]);
  useEffect(() => {
    fetchFilteredProducts();
  }, [fetchFilteredProducts]);
  useEffect(() => {
    const t = setTimeout(updateURL, 500);
    return () => clearTimeout(t);
  }, [updateURL]);
  useEffect(() => {
    setCurrentPage(1);
  }, [
    debouncedSearch,
    selectedCategory,
    minPrice,
    maxPrice,
    selectedRating,
    inStockOnly,
    sortBy,
    sortOrder,
  ]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setSelectedRating('all');
    setInStockOnly('all');
    setSortBy('createdAt');
    setSortOrder('desc');
    setCurrentPage(1);
    router.push('/products', { scroll: false });
  };

  const handleAddToCart = (product: ProductResponse, quantity: number) =>
    console.log('Add to cart:', product.name, 'qty:', quantity);
  const handleToggleFavorite = (product: ProductResponse) =>
    toggleFavorite(product.id);
  const handlePageChange = (newPage: number) => setCurrentPage(newPage);

  const hasActiveFilters = useMemo(
    () =>
      searchTerm ||
      selectedCategory !== 'all' ||
      minPrice ||
      maxPrice ||
      selectedRating !== 'all' ||
      inStockOnly !== 'all',
    [
      searchTerm,
      selectedCategory,
      minPrice,
      maxPrice,
      selectedRating,
      inStockOnly,
    ]
  );

  const productsByCategory = useMemo(() => {
    const grouped: Record<string, ProductResponse[]> = {};
    products.forEach(p => {
      const catId = p.categoryId || 'uncategorized';
      if (!grouped[catId]) grouped[catId] = [];
      grouped[catId].push(p);
    });
    return grouped;
  }, [products]);

  return (
    <div className='min-h-screen bg-gray-50/50'>
      {/* Filtres et recherche - directement dans le header */}
      <div className='bg-white border-b border-gray-100'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
          <div className='flex flex-col lg:flex-row lg:items-center gap-4'>
            <div className='flex-1 max-w-xl'>
              <div className='relative'>
                <Search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  type='search'
                  placeholder='Rechercher un produit...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10 h-10 bg-gray-50 border-gray-200 focus:bg-white rounded-lg focus:ring-0 focus:outline-none focus:border-blue-500'
                />
              </div>
            </div>
            <div className='flex items-center gap-2 flex-wrap'>
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
              >
                <SelectTrigger className='h-9 w-40 bg-gray-50 border-gray-200'>
                  <SelectValue placeholder='Catégorie' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Toutes</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={inStockOnly} onValueChange={setInStockOnly}>
                <SelectTrigger className='h-9 w-32 bg-gray-50 border-gray-200'>
                  <SelectValue placeholder='Stock' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous</SelectItem>
                  <SelectItem value='inStock'>En stock</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant={showFilters ? 'default' : 'outline'}
                size='sm'
                className='h-9'
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className='h-4 w-4 mr-2' />
                Filtres
              </Button>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className='h-9 w-28 bg-gray-50 border-gray-200'>
                  <SelectValue placeholder='Trier' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='createdAt'>Nouveaux</SelectItem>
                  <SelectItem value='price'>Prix ↑</SelectItem>
                  <SelectItem value='priceDesc'>Prix ↓</SelectItem>
                  <SelectItem value='name'>Nom</SelectItem>
                  <SelectItem value='averageRating'>Note</SelectItem>
                </SelectContent>
              </Select>
              <div className='hidden lg:flex bg-gray-100 rounded-lg p-0.5'>
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size='sm'
                  className='h-7 px-2'
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className='h-4 w-4' />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size='sm'
                  className='h-7 px-2'
                  onClick={() => setViewMode('list')}
                >
                  <List className='h-4 w-4' />
                </Button>
              </div>
              {hasActiveFilters && (
                <Button
                  variant='ghost'
                  size='sm'
                  className='h-9 text-gray-500'
                  onClick={handleResetFilters}
                >
                  <X className='h-4 w-4 mr-1' />
                  Reset
                </Button>
              )}
            </div>
          </div>
          {showFilters && (
            <div className='mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4'>
              <div>
                <Label className='text-xs font-medium text-gray-500 mb-2 block'>
                  Fourchette de prix
                </Label>
                <div className='flex items-center gap-2'>
                  <Input
                    type='number'
                    placeholder='Min'
                    value={minPrice}
                    onChange={e => setMinPrice(e.target.value)}
                    className='h-8 text-sm bg-gray-50 border-gray-200'
                  />
                  <span className='text-gray-400'>—</span>
                  <Input
                    type='number'
                    placeholder='Max'
                    value={maxPrice}
                    onChange={e => setMaxPrice(e.target.value)}
                    className='h-8 text-sm bg-gray-50 border-gray-200'
                  />
                </div>
              </div>
              <div>
                <Label className='text-xs font-medium text-gray-500 mb-2 block'>
                  Note minimum
                </Label>
                <Select
                  value={selectedRating}
                  onValueChange={setSelectedRating}
                >
                  <SelectTrigger className='h-8 bg-gray-50 border-gray-200'>
                    <SelectValue placeholder='Toutes' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Toutes</SelectItem>
                    <SelectItem value='5'>
                      <Star className='h-3 w-3 inline mr-1 fill-amber-400 text-amber-400' />
                      5★
                    </SelectItem>
                    <SelectItem value='4'>
                      <Star className='h-3 w-3 inline mr-1 fill-amber-400 text-amber-400' />
                      4★+
                    </SelectItem>
                    <SelectItem value='3'>
                      <Star className='h-3 w-3 inline mr-1 fill-amber-400 text-amber-400' />
                      3★+
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className='text-xs font-medium text-gray-500 mb-2 block'>
                  Disponibilité
                </Label>
                <Select value={inStockOnly} onValueChange={setInStockOnly}>
                  <SelectTrigger className='h-8 bg-gray-50 border-gray-200'>
                    <SelectValue placeholder='Tous' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les produits</SelectItem>
                    <SelectItem value='inStock'>
                      <Package className='h-3 w-3 inline mr-1' />
                      En stock
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
        <p className='text-sm text-gray-500'>
          {total} résultat{total !== 1 ? 's' : ''}
          {debouncedSearch && (
            <>
              {' '}
              pour{' '}
              <span className='font-medium text-gray-700'>
                "{debouncedSearch}"
              </span>
            </>
          )}
          {hasActiveFilters && (
            <span className='ml-1 text-gray-400'>
              (filtré{total !== 1 ? 's' : ''})
            </span>
          )}
        </p>
      </div>

      {selectedCategory === 'all' && !debouncedSearch && !hasActiveFilters ? (
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8'>
          {categories.slice(0, 6).map(category => {
            const categoryProducts = productsByCategory[category.id] || [];
            if (categoryProducts.length === 0) return null;
            return (
              <div key={category.id} className='mb-10'>
                <div className='flex items-center justify-between mb-4'>
                  <h2 className='text-lg font-semibold text-gray-900'>
                    {category.name}
                  </h2>
                  <Button
                    variant='link'
                    className='text-sm text-blue-600 h-auto p-0'
                    onClick={() => setSelectedCategory(category.id)}
                  >
                    Voir tout ({categoryProducts.length})
                  </Button>
                </div>
                <ProductGrid
                  products={categoryProducts.slice(0, 8)}
                  columns={4}
                  showCategory={false}
                  loading={isLoading}
                  favoriteIds={favorites}
                  onAddToCart={handleAddToCart}
                  onToggleFavorite={handleToggleFavorite}
                />
              </div>
            );
          })}
          {products.length > 0 && (
            <div className='mt-12 pt-8 border-t border-gray-100'>
              <h2 className='text-lg font-semibold text-gray-900 mb-4'>
                Tous les produits
              </h2>
              <ProductGrid
                products={products}
                columns={4}
                loading={isLoading}
                favoriteIds={favorites}
                onAddToCart={handleAddToCart}
                onToggleFavorite={handleToggleFavorite}
              />
            </div>
          )}
        </div>
      ) : (
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8'>
          <ProductGrid
            products={products}
            columns={4}
            loading={isLoading}
            favoriteIds={favorites}
            emptyMessage='Aucun produit ne correspond à vos critères'
            onAddToCart={handleAddToCart}
            onToggleFavorite={handleToggleFavorite}
          />
        </div>
      )}

      {totalPages > 1 && (
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'>
          <div className='flex items-center justify-center gap-1'>
            <Button
              variant='outline'
              size='sm'
              className='h-8'
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
            >
              Précédent
            </Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum =
                totalPages <= 5
                  ? i + 1
                  : page <= 3
                    ? i + 1
                    : page >= totalPages - 2
                      ? totalPages - 4 + i
                      : page - 2 + i;
              return (
                <Button
                  key={pageNum}
                  variant={pageNum === page ? 'default' : 'ghost'}
                  size='sm'
                  className='h-8 w-8 p-0'
                  onClick={() => handlePageChange(pageNum)}
                >
                  {pageNum}
                </Button>
              );
            })}
            <Button
              variant='outline'
              size='sm'
              className='h-8'
              disabled={page >= totalPages}
              onClick={() => handlePageChange(page + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
