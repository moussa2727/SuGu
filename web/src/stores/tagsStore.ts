import { Tag } from '@/src/types/tags.types';
import { create } from 'zustand';

interface TagsStore {
  // État
  tags: Tag[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setTags: (tags: Tag[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

export const useTagsStore = create<TagsStore>(set => ({
  // État initial
  tags: [],
  isLoading: false,
  error: null,

  // Actions
  setTags: tags => set({ tags }),

  setLoading: loading => set({ isLoading: loading }),

  setError: error => set({ error }),

  clearError: () => set({ error: null }),

  reset: () =>
    set({
      tags: [],
      isLoading: false,
      error: null,
    }),
}));
