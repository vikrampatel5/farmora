import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogApi, contentApi, farmsApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import type { ProductQuery } from '@/api/types';

export const useCategories = () =>
  useQuery({ queryKey: qk.categories, queryFn: catalogApi.categories, staleTime: 10 * 60_000 });

export const useProducts = (q: ProductQuery) =>
  useQuery({
    queryKey: qk.products(q),
    queryFn: ({ signal }) => catalogApi.products(q, signal),
    placeholderData: keepPreviousData,
  });

export const useFeatured = () => useQuery({ queryKey: qk.featured, queryFn: catalogApi.featured });

export const useProduct = (idOrSlug: string | undefined) =>
  useQuery({
    queryKey: qk.product(idOrSlug ?? ''),
    queryFn: () => catalogApi.product(idOrSlug!),
    enabled: Boolean(idOrSlug),
  });

export const useSuggestions = (q: string) =>
  useQuery({
    queryKey: qk.suggestions(q),
    queryFn: ({ signal }) => catalogApi.suggestions(q, signal),
    enabled: q.trim().length >= 1,
    staleTime: 60_000,
  });

export const useRecommendations = (id: number | undefined) =>
  useQuery({
    queryKey: qk.recommendations(id ?? 0),
    queryFn: () => catalogApi.recommendations(id!),
    enabled: Boolean(id),
  });

export const useBundles = () => useQuery({ queryKey: qk.bundles, queryFn: contentApi.bundles });
export const useRecipes = () =>
  useQuery({ queryKey: qk.recipes, queryFn: contentApi.recipes, staleTime: 10 * 60_000 });
export const useRecipe = (slug: string) =>
  useQuery({ queryKey: qk.recipe(slug), queryFn: () => contentApi.recipe(slug) });

export const useFarms = () =>
  useQuery({ queryKey: qk.farms, queryFn: farmsApi.list, staleTime: 10 * 60_000 });
export const useFarm = (slug: string) =>
  useQuery({ queryKey: qk.farm(slug), queryFn: () => farmsApi.get(slug) });
export const useHarvestCalendar = () =>
  useQuery({ queryKey: qk.harvestCalendar, queryFn: farmsApi.harvestCalendar });
export const useBatches = (farm?: string) =>
  useQuery({ queryKey: qk.batches(farm), queryFn: () => farmsApi.batches(farm) });
export const useBatch = (n: string) => useQuery({ queryKey: qk.batch(n), queryFn: () => farmsApi.batch(n) });
