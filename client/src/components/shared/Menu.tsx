import * as Dropdown from "@radix-ui/react-dropdown-menu"
import { EllipsisVertical } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "../../utils/cn"
import { IconButton } from "./Button"

export interface MenuItem {
  label: string
  icon?: ReactNode
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
  "data-cy"?: string
}
export function Menu({ label, items, trigger }: { label: string; items: (MenuItem | false | null)[]; trigger?: ReactNode }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        {trigger ?? (
          <IconButton label={label} data-cy="menu">
            <EllipsisVertical className="size-5" aria-hidden />
          </IconButton>
        )}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={6} collisionPadding={12} className="z-60 max-w-72 min-w-52 animate-pop-in rounded-2xl border border-line bg-surface p-1.5 shadow-pop">
          {items
            .filter((i): i is MenuItem => Boolean(i))
            .map((i, n) => (
              <Dropdown.Item
                key={`${n}-${i.label}`}
                disabled={i.disabled}
                onSelect={i.onSelect}
                data-cy={i["data-cy"]}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none select-none data-disabled:opacity-50 data-highlighted:bg-subtle [&_svg]:size-4.5 [&_svg]:shrink-0",
                  i.destructive ? "text-danger" : "text-fg",
                )}
              >
                {i.icon}
                <span className="min-w-0 break-words">{i.label}</span>
              </Dropdown.Item>
            ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}
