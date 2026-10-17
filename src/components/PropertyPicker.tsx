import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { CaretDown, MagnifyingGlass } from "@phosphor-icons/react";
import type { CSSProperty } from "@/lib/converter";
import { CSS_PROPERTIES, PROPERTY_DESCRIPTIONS } from "@/lib/converter";
import { cn } from "@/lib/utils";

type Category = "All" | "Spacing" | "Sizing" | "Typography" | "Border";

const CATEGORIES: Category[] = ["All", "Spacing", "Sizing", "Typography", "Border"];

const CATEGORY_MAP: Record<Exclude<Category, "All">, CSSProperty[]> = {
  Spacing: [
    "gap",
    "margin",
    "margin-block",
    "margin-bottom",
    "margin-inline",
    "margin-left",
    "margin-right",
    "margin-top",
    "padding",
    "padding-block",
    "padding-bottom",
    "padding-inline",
    "padding-left",
    "padding-right",
    "padding-top",
  ],
  Sizing: ["height", "width"],
  Typography: ["font-size", "letter-spacing", "line-height"],
  Border: ["border-radius"],
};

function getCategory(prop: CSSProperty): Exclude<Category, "All"> {
  for (const [cat, props] of Object.entries(CATEGORY_MAP) as [Exclude<Category, "All">, CSSProperty[]][]) {
    if (props.includes(prop)) return cat;
  }
  return "Spacing";
}

interface PropertyPickerProps {
  value: CSSProperty;
  onValueChange: (v: CSSProperty) => void;
}

import React from "react";

export const PropertyPicker = React.forwardRef<HTMLButtonElement, PropertyPickerProps>(
  function PropertyPicker({ value, onValueChange }, forwardedRef) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("All");
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(() => {
    let items: CSSProperty[] = activeCategory === "All" ? [...CSS_PROPERTIES] : [...CATEGORY_MAP[activeCategory]];
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((p) => p.toLowerCase().includes(q));
    }
    return items.sort();
  }, [activeCategory, search]);

  const isFiltered = search !== "" || activeCategory !== "All";

  const groupedItems = useMemo(() => {
    if (isFiltered) return null;
    const groups: { category: Exclude<Category, "All">; items: CSSProperty[] }[] = [];
    for (const cat of ["Spacing", "Sizing", "Typography", "Border"] as Exclude<Category, "All">[]) {
      groups.push({ category: cat, items: [...CATEGORY_MAP[cat]].sort() });
    }
    return groups;
  }, [isFiltered]);

  const flatList = useMemo(() => {
    if (isFiltered) return filteredItems;
    const flat: CSSProperty[] = [];
    if (groupedItems) {
      for (const g of groupedItems) flat.push(...g.items);
    }
    return flat;
  }, [isFiltered, filteredItems, groupedItems]);

  useEffect(() => {
    if (open) {
      setSearch("");
      setActiveCategory("All");
      setHighlightIndex(-1);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (highlightIndex < 0 || !listRef.current) return;
    const items = listRef.current.querySelectorAll("[data-selectable]");
    items[highlightIndex]?.scrollIntoView({ block: "nearest" });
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
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightIndex((i) => Math.min(i + 1, flatList.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (highlightIndex >= 0 && highlightIndex < flatList.length) {
          select(flatList[highlightIndex]);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    },
    [flatList, highlightIndex, select],
  );

  return (
    <div className="relative">
      {/* Trigger */}
      <button
        ref={(node) => {
          (triggerRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) (forwardedRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
        }}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-auto w-64 items-center justify-between bg-transparent rounded-[2px] px-4 py-3 text-base text-foreground outline-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/30"
        style={{ border: "1px solid hsl(var(--foreground) / 0.25)" }}
      >
        <span className="text-base">{value}</span>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-foreground/65">
            {activeCategory === "All" ? "all" : activeCategory.toLowerCase()}
          </span>
          <CaretDown size={14} className="text-foreground/65" />
        </div>
      </button>

      {/* Overlay */}
      {open && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

          {/* Panel */}
          <div
            ref={panelRef}
            className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-popover rounded-[2px] shadow-sm animate-modal-fade-in"
            style={{
              border: "1px solid hsl(var(--foreground) / 0.25)",
              height: "65vh",
              maxHeight: "85vh",
              display: "flex",
              flexDirection: "column",
            }}
            onKeyDown={handleKeyDown}
          >
            {/* Search */}
            <div
              className="flex items-center px-3 shrink-0"
              style={{ borderBottom: "1px solid hsl(var(--foreground) / 0.15)" }}
            >
              <MagnifyingGlass size={14} className="mr-2 shrink-0 text-foreground/65" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setHighlightIndex(-1);
                }}
                placeholder="Search properties…"
                className="flex h-10 w-full bg-transparent py-2 text-base outline-none placeholder:text-foreground/30"
              />
            </div>

            {/* Category chips */}
            <div
              className="flex flex-wrap gap-1.5 px-3 py-2 shrink-0"
              style={{ borderBottom: "1px solid hsl(var(--foreground) / 0.15)" }}
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setHighlightIndex(-1);
                  }}
                  className={cn(
                    "px-2.5 py-0.5 text-sm font-medium transition-colors rounded-[2px]",
                    activeCategory === cat
                      ? "bg-foreground text-background"
                      : "bg-transparent text-foreground/65 hover:text-foreground",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* List */}
            <div
              ref={listRef}
              className="overflow-y-auto p-1 scrollbar-editorial"
              style={{ flex: "1 1 0", minHeight: 0 }}
            >
              {flatList.length === 0 ? (
                <p className="py-6 text-center text-sm text-foreground/65">No properties found.</p>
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
                    <div className="px-2 py-1.5 text-[13px] font-medium uppercase tracking-widest text-foreground/65">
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
        </>
      )}
    </div>
  );
});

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
        "flex w-full items-center justify-between rounded-[2px] px-2 py-1.5 text-base outline-none transition-colors",
        isSelected
          ? "bg-foreground text-background"
          : isHighlighted
            ? "bg-[hsl(var(--foreground)/0.07)]"
            : "hover:bg-[hsl(var(--foreground)/0.05)]",
        isSelected && isHighlighted && "ring-1 ring-inset ring-background/60",
      )}
    >
      <span>{prop}</span>
      <span className={cn("text-sm", isSelected ? "text-background/70" : isHighlighted ? "text-foreground/70" : "text-foreground/65")}>
        {PROPERTY_DESCRIPTIONS[prop]}
      </span>
    </button>
  );
}
