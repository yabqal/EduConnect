import { apiRequest } from "./client";

export type CategoryRecord = {
  id?: string;
  categoryId?: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

const normCategory = (raw: Record<string, unknown>): CategoryRecord => ({
  id: String(raw.id ?? raw.Id ?? raw.categoryId ?? raw.CategoryId ?? ""),
  categoryId: String(raw.categoryId ?? raw.CategoryId ?? raw.id ?? raw.Id ?? ""),
  name: String(raw.name ?? raw.Name ?? ""),
  description: String(raw.description ?? raw.Description ?? ""),
  isActive: Boolean(raw.isActive ?? raw.IsActive ?? true),
  createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ""),
  updatedAt: String(raw.updatedAt ?? raw.UpdatedAt ?? ""),
});

export const fetchCategories = async (includeInactive: boolean = false) => {
  const data = await apiRequest<Record<string, unknown>[]>(
    `/api/category?includeInactive=${includeInactive}`
  );
  return (data ?? []).map(normCategory);
};

export const fetchActiveCategories = async () => {
  return fetchCategories(false);
};
