import { useMemo } from 'react';

export interface CatalogModel {
  id: string;
  brand: string;
  model: string;
  displayName: string;
  type: string;
  priceRaw: string | null;
  priceDisplay: string | null;
  priceValue: number | null;
  shopLink: string | null;
  reviewScore: string | null;
  reviewLink: string | null;
  fileRefs: string[];
  suffixLabels: string[];
}

interface IndexedModel extends CatalogModel {
  // Precomputed lowercase fields for fast search
  _brandLower: string;
  _modelLower: string;
  _displayNameLower: string;
  _typeLower: string;
}

/**
 * Builds a precomputed search index from models.
 * Lowercase fields are computed once, not on every search.
 */
export function useSearchIndex(models: CatalogModel[]): IndexedModel[] {
  return useMemo(() => {
    return models.map((model) => ({
      ...model,
      _brandLower: model.brand.toLowerCase().trim(),
      _modelLower: model.model.toLowerCase().trim(),
      _displayNameLower: model.displayName.toLowerCase().trim(),
      _typeLower: (model.type || 'unknown').toLowerCase().trim(),
    }));
  }, [models]);
}

/**
 * Filters indexed models with precomputed lowercase comparisons.
 * All filtering is done against the indexed fields.
 */
export function useFilteredModels(
  indexedModels: IndexedModel[],
  brandFilter: string,
  typeFilter: string,
  searchQuery: string
): CatalogModel[] {
  return useMemo(() => {
    const normalizedBrand = brandFilter && brandFilter !== 'all' 
      ? brandFilter.toLowerCase().trim() 
      : null;
    const normalizedType = typeFilter && typeFilter !== 'all' 
      ? typeFilter.toLowerCase().trim() 
      : null;
    const normalizedSearch = searchQuery.trim().toLowerCase();

    let result = indexedModels;

    // Brand filter - exact match on precomputed field
    if (normalizedBrand) {
      result = result.filter((m) => m._brandLower === normalizedBrand);
    }

    // Type filter - exact match on precomputed field
    if (normalizedType) {
      result = result.filter((m) => 
        m._typeLower !== 'unknown' && m._typeLower === normalizedType
      );
    }

    // Search filter - includes check on precomputed fields
    if (normalizedSearch) {
      result = result.filter((m) =>
        m._brandLower.includes(normalizedSearch) ||
        m._modelLower.includes(normalizedSearch) ||
        m._displayNameLower.includes(normalizedSearch)
      );
    }

    return result;
  }, [indexedModels, brandFilter, typeFilter, searchQuery]);
}
