import { Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useCategories, useCategoryActions } from "../../hooks/useCatalogue"
import type { Category } from "../../types/catalogue.types"
import { plural } from "../../utils/labels"
import { Button, IconButton } from "../shared/Button"
import { RowList, Section } from "../shared/Layout"
import { ConfirmDialog, PromptDialog } from "../shared/Modal"
import { QueryState } from "../shared/States"

export function CategorySettings() {
  const { data, loading, error, refresh } = useCategories()
  const { create, rename, remove } = useCategoryActions()
  const [adding, setAdding] = useState(false)
  const [renaming, setRenaming] = useState<Category | null>(null)
  const [removing, setRemoving] = useState<Category | null>(null)
  return (
    <Section
      title="Categories"
      description="They group your shopping lists. The built-in ones can't be changed."
      action={
        <Button size="sm" onClick={() => setAdding(true)} icon={<Plus className="size-4" aria-hidden />} data-cy="category-add">
          Add
        </Button>
      }
    >
      <QueryState loading={loading} error={error} onRetry={refresh}>
        <RowList aria-label="Categories">
          {data?.map((c) => (
            <li key={c.id} className="flex min-h-14 items-center gap-2 py-1.5 pr-2 pl-4">
              <span className="min-w-0 flex-1 text-sm font-medium break-words">{c.name}</span>
              <span className="text-xs text-fg-muted">{plural(c.itemCount, "item")}</span>
              {c.custom && (
                <>
                  <IconButton label={`Rename ${c.name}`} onClick={() => setRenaming(c)} data-cy="category-rename">
                    <Pencil className="size-4.5" aria-hidden />
                  </IconButton>
                  <IconButton label={`Remove ${c.name}`} onClick={() => setRemoving(c)} data-cy="category-remove">
                    <Trash2 className="size-4.5" aria-hidden />
                  </IconButton>
                </>
              )}
            </li>
          ))}
        </RowList>
      </QueryState>
      <PromptDialog
        open={adding}
        title="Add a category"
        label="Name"
        confirmLabel="Add"
        minLength={2}
        maxLength={60}
        loading={create.loading}
        onCancel={() => setAdding(false)}
        onSubmit={(name) => create.run(name, { onSuccess: () => setAdding(false) })}
      />
      <PromptDialog
        open={renaming !== null}
        title="Rename category"
        label="Name"
        initialValue={renaming?.name}
        confirmLabel="Rename"
        minLength={2}
        maxLength={60}
        loading={rename.loading}
        onCancel={() => setRenaming(null)}
        onSubmit={(name) => renaming && rename.run({ id: renaming.id, name }, { onSuccess: () => setRenaming(null) })}
      />
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? "category"}?`}
        message={removing?.itemCount ? `${plural(removing.itemCount, "item")} will have no category. Nothing else changes.` : "Nothing uses it."}
        confirmLabel="Remove"
        destructive
        loading={remove.loading}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && remove.run(removing.id, { onSuccess: () => setRemoving(null) })}
      />
    </Section>
  )
}
