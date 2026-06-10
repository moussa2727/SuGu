// components/providers/CategoryProvider.tsx

"use client";

import { useEffect, useRef } from "react";
import { useCategory } from "@/src/hooks/useCategory";

export function CategoryProvider({ children }: { children: React.ReactNode }) {
  const { fetchCategoryTree, categoryTree, isLoading } = useCategory();
  const hasFetched = useRef(false);

  useEffect(() => {
    if (!hasFetched.current && !isLoading && categoryTree.length === 0) {
      hasFetched.current = true;
      fetchCategoryTree();
    }
  }, [fetchCategoryTree, isLoading, categoryTree.length]);

  return <>{children}</>;
}
