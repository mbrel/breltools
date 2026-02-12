import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { CSSProperty } from '@/lib/converter';
import { CSS_PROPERTIES, PROPERTY_DESCRIPTIONS } from '@/lib/converter';
import { cn } from '@/lib/utils';

type Category = 'All' | 'Spacing' | 'Sizing' | 'Typography' | 'Border';

const CATEGORIES: Category[] = ['All', 'Spacing', 'Sizing', 'Typography', 'Border'];

const CATEGORY_MAP: Record<Exclude<Category, 'All'>, CSSProperty[]> = {
  Spacing: [
    'gap', 'margin', 'margin-block', 'margin-bottom', 'margin-inline',
    'margin-left', 'margin-right', 'margin-top', 'padding', 'padding-block',
    'padding-bottom', 'padding-inline', 'padding-left', 'padding-right', 'padding-top',
  ],
  Sizing: ['height', 'width'],
  Typography: ['font-size', 'letter-spacing', 'line-height'],
  Border: ['border-radius'],
};

function getCategory(prop: CSSProperty): Exclude<Category, 'All'> {
  for (const [cat, props] of Object.entries(CATEGORY_MAP) as [Exclude<Category, 'All'>, CSSProperty[]][]) {
    if (props.includes(prop)) return cat;
  }
  return 'Spacing';
}

interface PropertyPickerProps {
  value: CSSProperty;
  onValueChange: (v: CSSProperty) => void;
}

export function PropertyPicker({ value, onValueChange }: PropertyPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter logic
  const filteredItems = useMemo(() => {
    let items: CSSProperty[] =
      activeCategory === 'All' ? [...CSS_PROPERTIES] : [...CATEGORY_MAP[activeCategory]];
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((p) => p.toLowerCase().includes(q));
    }
    return items.sort();
  }, [activeCategory, search]);

  const isFiltered = search !== '' || activeCategory !== 'All';

  // Grouped items for unfiltered view
  const groupedItems = useMemo(() => {
    if (isFiltered) return null;
    const groups: { category: Exclude<Category, 'All'>; items: CSSProperty[] }[] = [];
    for (const cat of ['Spacing', 'Sizing', 'Typography', 'Border'] as Exclude<Category, 'All'>[]) {
      groups.push({ category: cat, items: [...CATEGORY_MAP[cat]].sort() });
    }
    return groups;
  }, [isFiltered]);

  // Flat list for keyboard nav
  const flatList = useMemo(() => {
    if (isFiltered) return filteredItems;
    const flat: CSSProperty[] = [];
    if (groupedItems) {
      for (const g of groupedItems) flat.push(...g.items);
    }
    return flat;
  }, [isFiltered, filteredItems, groupedItems]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setSearch('');
      setActiveCategory('All');
      setHighlightIndex(-1);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightIndex < 0 || !listRef.current) return;
    const items = listRef.current.querySelectorAll('[data-selectable]');
    items[highlightIndex]?.scrollIntoView({ block: 'nearest' });
  }, [highlightIndex]);

  const select = useCallback(
    (prop: CSSProperty) => {
      onValueChange(prop);
      setOpen(false);
    },
    [onValueChange],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightIndex((i) => Math.min(i + 1, flatList.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (highlightIndex >= 0 && highlightIndex < flatList.length) {
          select(flatList[highlightIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    },
    [flatList, highlightIndex, select],
  );

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <div className="flex flex-col items-start gap-0.5">
          <span className="font-medium">{value}</span>
          <span className="text-xs text-muted-foreground">{PROPERTY_DESCRIPTIONS[value]}</span>
        </div>
        <ChevronDown className="h-4 w-4 opacity-50" />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 z-50 mt-1 w-full rounded-xl border bg-popover shadow-md animate-in fade-in-0 zoom-in-95">
          {/* Search */}
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setHighlightIndex(-1);
              }}
              placeholder="Search properties…"
              className="flex h-10 w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {/* Category chips */}
          <div className="flex flex-wrap gap-1.5 border-b px-3 py-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setHighlightIndex(-1);
                }}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
                  activeCategory === cat
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* List */}
          <div ref={listRef} className="max-h-[260px] overflow-y-auto p-1">
            {flatList.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No properties found.
              </p>
            ) : isFiltered ? (
              filteredItems.map((prop, i) => (
                <ItemRow
                  key={prop}
                  prop={prop}
                  isSelected={prop === value}
                  isHighlighted={i === highlightIndex}
                  onSelect={select}
                />
              ))
            ) : (
              groupedItems?.map((group) => (
                <div key={group.category}>
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    {group.category}
                  </div>
                  {group.items.map((prop) => {
                    const flatIdx = flatList.indexOf(prop);
                    return (
                      <ItemRow
                        key={prop}
                        prop={prop}
                        isSelected={prop === value}
                        isHighlighted={flatIdx === highlightIndex}
                        onSelect={select}
                      />
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ItemRow({
  prop,
  isSelected,
  isHighlighted,
  onSelect,
}: {
  prop: CSSProperty;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelect: (p: CSSProperty) => void;
}) {
  return (
    <button
      type="button"
      data-selectable
      onClick={() => onSelect(prop)}
      className={cn(
        'flex w-full flex-col items-start justify-center rounded-sm px-2 py-2 text-sm outline-none',
        isHighlighted && 'bg-accent text-accent-foreground',
        isSelected && !isHighlighted && 'font-medium',
      )}
    >
      <span className="font-medium">{prop}</span>
      <span className={cn('text-xs', isHighlighted ? 'text-accent-foreground/70' : 'text-muted-foreground')}>
        {PROPERTY_DESCRIPTIONS[prop]}
      </span>
    </button>
  );
}
