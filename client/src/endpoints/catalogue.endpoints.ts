import { wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { CatalogueItem, Category } from "../types/catalogue.types"

export const CatalogueEndpoints = {
  items: (params: ListParams & { categoryId?: string }) => wrapCall<CatalogueItem[]>("GET", "/items", params),
  categories: () => wrapCall<Category[]>("GET", "/categories"),
  createCategory: (name: string) => wrapCall<{ id: string; name: string }>("POST", "/categories", { name }),
  renameCategory: (id: string, name: string) => wrapCall("PATCH", `/categories/${id}`, { name }),
  removeCategory: (id: string) => wrapCall("DELETE", `/categories/${id}`),
}
