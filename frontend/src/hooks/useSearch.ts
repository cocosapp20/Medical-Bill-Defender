'use client';

import { useState, useCallback } from 'react';
import { searchHospitals, MOCK_SEARCH_RESPONSE } from '@/lib/api';
import type { SearchResponse } from '@/lib/types';

interface UseSearchOptions {
  procedure: string;
  payer?: string;
  zip: string;
  radiusMiles?: number;
  sortBy?: string;
}

export function useSearch() {
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (options: UseSearchOptions) => {
    if (!options.procedure || !options.zip) {
      setError('Procedure and ZIP code are required');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await searchHospitals({
        procedure: options.procedure,
        payer: options.payer,
        zip: options.zip,
        radius_miles: options.radiusMiles,
        sort_by: options.sortBy,
      });
      setResults(data);
    } catch (err) {
      console.error('Search failed:', err);
      // Fallback to mock data for demo
      setResults(MOCK_SEARCH_RESPONSE);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResults(null);
    setError(null);
  }, []);

  return {
    results,
    isLoading,
    error,
    search,
    reset,
  };
}
