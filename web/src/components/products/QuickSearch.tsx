'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, X, Loader2 } from 'lucide-react';
import { Input } from '@/src/components/ui/input';
import { useDebounce } from '@/src/hooks/useDebounce';
import { parseSearchQuery } from '@/src/lib/search-utils';
import { cn } from '@/src/lib/utils';
import { productsService } from '@/src/services/products.service';
import { ProductResponse } from '@/src/types/products.types';

interface QuickSearchProps {
  className?: string;
  placeholder?: string;
  onProductClick?: (product: ProductResponse) => void;
  delay?: number;
}

export function QuickSearch({
  className,
  placeholder = 'Rechercher un produit...',
  onProductClick,
  delay = 300,
}: QuickSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);

  const initialQuery =
    searchParams.get('q') || searchParams.get('search') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ProductResponse[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const debouncedQuery = useDebounce(query, delay);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchProducts = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      // Parser la requête pour extraire prix/référence
      const parsed = parseSearchQuery(searchQuery);

      const params: any = {
        page: 1,
        limit: 8,
      };

      // Ajouter le texte de recherche
      if (parsed.text.trim()) {
        params.search = parsed.text.trim();
      }

      // Ajouter le prix si détecté
      if (parsed.price !== undefined) {
        params.minPrice = parsed.price * 0.9;
        params.maxPrice = parsed.price * 1.1;
      }

      // Ajouter la référence si détectée
      if (parsed.reference) {
        params.reference = parsed.reference;
      }

      const response = await productsService.getAllProducts(params);

      if (response.success && response.data?.data) {
        setResults(response.data.data);
      } else {
        setResults([]);
      }
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    searchProducts(debouncedQuery);
  }, [debouncedQuery, searchProducts]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setIsOpen(value.length > 0);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    // Nettoyer l'URL
    router.push('/products', { scroll: false });
  };

  const handleProductClick = (product: ProductResponse) => {
    if (onProductClick) {
      onProductClick(product);
    } else {
      router.push(`/products/${product.slug}`);
    }
    setIsOpen(false);
    setQuery('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      // Mettre à jour l'URL avec le paramètre de recherche
      router.push(`/products?search=${encodeURIComponent(query.trim())}`, {
        scroll: false,
      });
      setIsOpen(false);
    }
  };

  const handleViewAllResults = () => {
    router.push(`/products?search=${encodeURIComponent(query)}`, {
      scroll: false,
    });
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <form onSubmit={handleSubmit}>
        <div className='relative'>
          <Search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
          <Input
            type='search'
            value={query}
            onChange={handleInputChange}
            onFocus={() => query.length > 0 && setIsOpen(true)}
            placeholder={placeholder}
            className='pl-10 pr-10 h-10 bg-gray-50 border-gray-200 focus:bg-white focus:border-gray-300 rounded-lg focus:ring-0 focus:outline-none focus:ring-offset-0'
            aria-label='Rechercher un produit'
          />
          {query && (
            <button
              type='button'
              onClick={handleClear}
              className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors'
              aria-label='Effacer la recherche'
            >
              {isLoading ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <X className='h-4 w-4' />
              )}
            </button>
          )}
        </div>
      </form>

      {isOpen && query.length > 0 && (
        <div className='absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl shadow-gray-200/50 border border-gray-100 z-50 max-h-96 overflow-y-auto'>
          {results.length > 0 ? (
            <ul className='py-1'>
              {results.map(product => (
                <li key={product.id}>
                  <button
                    onClick={() => handleProductClick(product)}
                    className='w-full px-4 py-2.5 flex items-center gap-3 hover:bg-gray-50 text-left transition-colors'
                  >
                    <div className='w-10 h-10 bg-gray-100 rounded-lg overflow-hidden shrink-0'>
                      {product.photoUrl ? (
                        <img
                          src={product.photoUrl}
                          alt={product.name}
                          className='w-full h-full object-cover'
                        />
                      ) : (
                        <div className='w-full h-full flex items-center justify-center'>
                          <span className='text-lg opacity-40'>📦</span>
                        </div>
                      )}
                    </div>
                    <div className='flex-1 min-w-0'>
                      <p className='font-medium text-gray-900 truncate text-sm'>
                        {product.name}
                      </p>
                      <div className='flex items-center gap-2 text-xs text-gray-500'>
                        {product.reference && (
                          <span>Réf: {product.reference}</span>
                        )}
                        <span className='font-semibold text-gray-900'>
                          {product.price?.toFixed(2)} €
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
              {results.length >= 8 && (
                <li className='border-t border-gray-100'>
                  <button
                    onClick={handleViewAllResults}
                    className='w-full px-4 py-2.5 text-center text-sm text-blue-600 hover:bg-gray-50 font-medium'
                  >
                    Voir tous les résultats ({results.length}+)
                  </button>
                </li>
              )}
            </ul>
          ) : (
            <div className='px-4 py-6 text-center text-gray-500'>
              <Search className='h-6 w-6 mx-auto mb-2 text-gray-300' />
              <p className='text-sm'>Aucun résultat pour "{query}"</p>
              <p className='text-xs text-gray-400 mt-1'>
                Essayez un autre mot-clé
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default QuickSearch;
