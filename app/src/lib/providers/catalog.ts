import catalog from "@/data/models.catalog.json";

export type CatalogItem = {
  id: string;
  label: string;
  providerType: "volcengine_ark" | "openai_compat";
  role: "chat" | "vision" | "image";
  modelId: string;
  defaultBaseUrl: string;
};

export function listCatalog(role?: "chat" | "vision" | "image"): CatalogItem[] {
  const all = catalog as CatalogItem[];
  return role ? all.filter((c) => c.role === role) : all;
}
