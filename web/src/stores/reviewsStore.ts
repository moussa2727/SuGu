/**
 * Store Zustand pour la gestion des avis
 */
import { ReviewResponse, ReviewListResponse } from '@/src/types/reviews.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface ReviewsState {
  // Liste des avis (admin)
  reviews: ReviewResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Avis de l'utilisateur connecté
  myReviews: ReviewResponse[];
  myReviewsTotal: number;

  // Avis d'un produit (public)
  productReviews: ReviewResponse[];

  // Avis sélectionné (détail)
  selectedReview: ReviewResponse | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setReviews: (data: ReviewListResponse) => void;
  setMyReviews: (data: ReviewListResponse) => void;
  setProductReviews: (reviews: ReviewResponse[]) => void;
  setSelectedReview: (review: ReviewResponse | null) => void;
  addReview: (review: ReviewResponse) => void;
  updateReview: (id: string, updates: Partial<ReviewResponse>) => void;
  removeReview: (id: string) => void;
  updateReviewLikes: (id: string, likes: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  reviews: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  myReviews: [],
  myReviewsTotal: 0,
  productReviews: [],
  selectedReview: null,
  isLoading: false,
  error: null,
};

export const useReviewsStore = create<ReviewsState>()(
  persist(
    set => ({
      ...initialState,

      setReviews: data =>
        set({
          reviews: data.data,
          total: data.meta.total,
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
        }),

      setMyReviews: data =>
        set({
          myReviews: data.data,
          myReviewsTotal: data.meta.total,
        }),

      setProductReviews: reviews =>
        set({
          productReviews: reviews,
        }),

      setSelectedReview: review =>
        set({
          selectedReview: review,
        }),

      addReview: review =>
        set(state => ({
          reviews: [review, ...state.reviews],
          myReviews: [review, ...state.myReviews],
          total: state.total + 1,
          myReviewsTotal: state.myReviewsTotal + 1,
        })),

      updateReview: (id, updates) =>
        set(state => ({
          reviews: state.reviews.map(r =>
            r.id === id ? { ...r, ...updates } : r
          ),
          myReviews: state.myReviews.map(r =>
            r.id === id ? { ...r, ...updates } : r
          ),
          selectedReview:
            state.selectedReview?.id === id
              ? { ...state.selectedReview, ...updates }
              : state.selectedReview,
        })),

      removeReview: id =>
        set(state => ({
          reviews: state.reviews.filter(r => r.id !== id),
          myReviews: state.myReviews.filter(r => r.id !== id),
          total: state.total - 1,
          myReviewsTotal: state.myReviewsTotal - 1,
          selectedReview:
            state.selectedReview?.id === id ? null : state.selectedReview,
        })),

      updateReviewLikes: (id, likes) =>
        set(state => ({
          reviews: state.reviews.map(r => (r.id === id ? { ...r, likes } : r)),
          selectedReview:
            state.selectedReview?.id === id
              ? { ...state.selectedReview, likes }
              : state.selectedReview,
        })),

      setLoading: isLoading => set({ isLoading }),

      setError: error => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: 'reviews-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: state => ({
        // Ne persister que les données essentielles
        myReviews: state.myReviews,
        myReviewsTotal: state.myReviewsTotal,
      }),
    }
  )
);

// Hook helper pour accéder au store
export function useReviewsStoreHook() {
  const store = useReviewsStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasReviews: store.reviews.length > 0,
    hasMyReviews: store.myReviews.length > 0,
  };
}
