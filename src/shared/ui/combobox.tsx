import { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
export interface ComboboxOption {
  value: string;
  label: string;
}
// shadcn/ui composition: Radix Popover + cmdk Command, with local theme styles.
export function Combobox({
  id,
  value,
  options,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  options: readonly ComboboxOption[];
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? `${id}-popup` : undefined}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="field-control flex w-full items-center justify-between text-left"
        >
          {options.find((o) => o.value === value)?.label ?? 'Choose a country'}
          <ChevronsUpDown size={15} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          id={`${id}-popup`}
          aria-label="Choose a country"
          align="start"
          sideOffset={8}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-56 rounded-xl border border-border bg-background p-2 shadow-xl"
        >
          <Command label="Search countries">
            <div className="flex items-center gap-2 border-b border-border px-2">
              <Search size={16} />
              <Command.Input
                placeholder="Search countries…"
                className="h-11 w-full bg-transparent outline-none"
              />
            </div>
            <Command.List className="max-h-64 overflow-auto py-1">
              <Command.Empty className="p-3 text-sm">No countries found.</Command.Empty>
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-md px-3 py-3 text-sm data-[selected=true]:bg-secondary"
                >
                  {option.label}
                  {value === option.value && <Check size={16} />}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
