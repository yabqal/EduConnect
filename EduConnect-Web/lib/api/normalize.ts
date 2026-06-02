/** Normalize API records (PascalCase or camelCase) */

export const str = (raw: Record<string, unknown>, ...keys: string[]): string => {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "string") return v;
  }
  return "";
};

export const num = (raw: Record<string, unknown>, ...keys: string[]): number => {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const p = Number(v);
      if (Number.isFinite(p)) return p;
    }
  }
  return 0;
};

export const bool = (raw: Record<string, unknown>, ...keys: string[]): boolean => {
  for (const key of keys) {
    const v = raw[key];
    if (typeof v === "boolean") return v;
  }
  return false;
};

export const guid = (raw: Record<string, unknown>, ...keys: string[]): string =>
  str(raw, ...keys);
