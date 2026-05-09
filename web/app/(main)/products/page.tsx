'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Grid,
  List,
  Filter,
  X,
  Package,
} from 'lucide-react';
import { ProductGrid } from '@/components/products/ProductGrid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useProductStore } from '@/stores/product.store';
import { useCategoryStore } from '@/stores/category.store';

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Stores existants
  const {
    products,
    isLoading,
    fetchProducts,
    total,
    page,
  } = useProductStore();
  
  const {
    categories,
    fetchCategories,
  } = useCategoryStore();

  // ✅ Assurer que categories est toujours un tableau
  const categoriesArray = Array.isArray(categories) ? categories : [];

  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'all';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialRating = searchParams.get('rating') || 'all';
  const initialStock = searchParams.get('inStock') || 'all';
  const initialSortBy = searchParams.get('sortBy') || 'createdAt';
  const initialSortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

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
  
  // Debounce manuel
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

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
    const query: {
      page: number;
      limit: number;
      sortBy?: string;
      order?: 'asc' | 'desc';
      search?: string;
      categoryId?: string;
      minPrice?: number;
      maxPrice?: number;
    } = {
      page: currentPage,
      limit: 12,
      sortBy: sortBy === 'priceDesc' ? 'price' : sortBy,
      order: sortBy === 'priceDesc' ? 'desc' : sortOrder,
    };
    
    if (debouncedSearch) query.search = debouncedSearch;
    if (selectedCategory !== 'all') query.categoryId = selectedCategory;
    if (minPrice) query.minPrice = parseFloat(minPrice);
    if (maxPrice) query.maxPrice = parseFloat(maxPrice);
    
    fetchProducts(query);
  }, [
    currentPage,
    debouncedSearch,
    selectedCategory,
    minPrice,
    maxPrice,
    sortBy,
    sortOrder,
    fetchProducts,
  ]);

  // Charger les catégories
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);
  
  // Charger les produits quand les filtres changent
  useEffect(() => {
    fetchFilteredProducts();
  }, [fetchFilteredProducts]);
  
  // Mettre à jour l'URL
  useEffect(() => {
    const t = setTimeout(updateURL, 500);
    return () => clearTimeout(t);
  }, [updateURL]);
  
  // Reset à la page 1 quand les filtres changent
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

  // Calculer totalPages
  const totalPages = Math.ceil(total / 12);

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

  const handleAddToCart = (product: any, quantity: number) => {
    console.log('Add to cart:', product.name, 'qty:', quantity);
  };
  
  const handleToggleFavorite = (product: any) => {
    console.log('Toggle favorite:', product.id);
  };
  
  const handlePageChange = (newPage: number) => setCurrentPage(newPage);

  const hasActiveFilters = useMemo(
    () =>
      searchTerm !== '' ||
      selectedCategory !== 'all' ||
      minPrice !== '' ||
      maxPrice !== '' ||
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

  // Grouper les produits par catégorie (avec categoriesArray)
  const productsByCategory = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    products.forEach((p: any) => {
      const catId = p.categoryId || 'uncategorized';
      if (!grouped[catId]) grouped[catId] = [];
      grouped[catId].push(p);
    });
    return grouped;
  }, [products]);

  return (
    <div className='min-h-screen bg-gray-50/50'>
      {/* Header avec filtres */}
      <div className='bg-white border-b border-gray-100'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
          <div className='flex flex-col lg:flex-row lg:items-center gap-4'>
            {/* Recherche */}
            <div className='flex-1 max-w-xl'>
              <div className='relative'>
                <Search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  type='search'
                  placeholder='Rechercher un produit...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10 h-10 bg-gray-50 border-gray-200 focus:bg-white rounded-lg'
                />
              </div>
            </div>
            
            {/* Filtres rapides */}
            <div className='flex items-center gap-2 flex-wrap'>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className='h-9 w-40 bg-gray-50 border-gray-200'>
                  <SelectValue placeholder='Catégorie' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Toutes</SelectItem>
                  {categoriesArray.map((cat) => (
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
              
              {/* Vue Grid/List */}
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
          
          {/* Filtres avancés */}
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
                <Select value={selectedRating} onValueChange={setSelectedRating}>
                  <SelectTrigger className='h-8 bg-gray-50 border-gray-200'>
                    <SelectValue placeholder='Toutes' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Toutes</SelectItem>
                    <SelectItem value='5'>5★</SelectItem>
                    <SelectItem value='4'>4★+</SelectItem>
                    <SelectItem value='3'>3★+</SelectItem>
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

      {/* Résultats count */}
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
        <p className='text-sm text-gray-500'>
          {total} résultat{total !== 1 ? 's' : ''}
          {debouncedSearch && (
            <>
              {' '}pour{' '}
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

      {/* Affichage des produits */}
      {selectedCategory === 'all' && !debouncedSearch && !hasActiveFilters ? (
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8'>
          {categoriesArray.slice(0, 6).map((category: any) => {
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
                  favoriteIds={[]}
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
                favoriteIds={[]}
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
            favoriteIds={[]}
            emptyMessage='Aucun produit ne correspond à vos critères'
            onAddToCart={handleAddToCart}
            onToggleFavorite={handleToggleFavorite}
          />
        </div>
      )}

      {/* Pagination */}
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
              let pageNum: number;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (page <= 3) {
                pageNum = i + 1;
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = page - 2 + i;
              }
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