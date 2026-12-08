"use client";

import type { TermKind } from "@movie-recs/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import { searchTerms } from "@/lib/api";
import { capitalizeWords } from "@/lib/names";
import { labelClass } from "@/lib/ui";

type TermFilterProps = {
  kind: TermKind;
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
};

/** A type-ahead filter: type part of a keyword, studio or style, pick one, and it becomes a filter. */
const TermFilter = ({ kind, label, value, onChange }: TermFilterProps) => {
  const [text, setText] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const listId = useId();
  const labelId = useId();

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebounced(text);
    }, 250);
    return () => {
      clearTimeout(handler);
    };
  }, [text]);

  // Before anything is typed, list the most-used terms so people can see what kind of entries exist
  const q = debounced.trim();
  const { data, isFetching } = useQuery({
    queryKey: ["terms", kind, q],
    queryFn: () => searchTerms(kind, q, q === "" ? 20 : 8),
    enabled: open,
  });

  function pick(term: string) {
    onChange(term);
    setText("");
    setDebounced("");
    setOpen(false);
  }

  // A term is chosen: show it with a button that removes it
  if (value) {
    return (
      <div className="grid gap-2">
        <span className={labelClass}>{label}</span>
        <span className="flex h-10 min-w-0 items-center justify-between gap-2 rounded-md border border-tungsten/60 bg-ink pr-1 pl-3 text-sm text-screen">
          <span className="truncate">
            {kind === "subgenre" ? capitalizeWords(value) : value}
          </span>
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label={`Remove ${label.toLowerCase()} filter ${value}`}
            className="grid size-8 shrink-0 place-items-center rounded text-base text-dim hover:bg-line hover:text-screen"
          >
            ×
          </button>
        </span>
      </div>
    );
  }

  const showList = open && data !== undefined;
  const browsing = text.trim() === "";

  return (
    // A div, not a <label>: a label passes its hover on to the box, so the outline showed over the text too
    <div className="relative grid gap-2">
      <span id={labelId} className={labelClass}>
        {label}
      </span>
      <input
        type="text"
        aria-labelledby={labelId}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter" && data?.[0]) {
            e.preventDefault();
            pick(data[0].value);
          }
        }}
        placeholder="Pick or type"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        className="h-10 w-full min-w-0 rounded-md border border-line bg-ink px-3 text-sm text-screen transition-colors placeholder:text-dim/70 hover:border-dim focus:border-screen/70 focus:outline-none"
      />

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute top-full right-0 left-0 z-30 mt-1 max-h-72 min-w-56 overflow-y-auto rounded-md border border-line bg-panel py-1 shadow-2xl transition-opacity ${isFetching ? "opacity-70" : ""}`}
        >
          {browsing && data.length > 0 && (
            <li
              role="presentation"
              className="px-3 pt-1 pb-1.5 text-xs text-dim"
            >
              Most used, by number of films
            </li>
          )}
          {data.length === 0 && (
            <li className="px-3 py-2 text-sm text-dim">
              {browsing
                ? "Nothing to show yet"
                : `No matches for "${text.trim()}"`}
            </li>
          )}
          {data.map((term) => (
            <li key={term.value} role="option" aria-selected={false}>
              <button
                type="button"
                // mousedown fires before the input's blur, so the list is still there to click
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(term.value);
                }}
                className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm text-screen hover:bg-line"
              >
                <span className="truncate">
                  {kind === "subgenre"
                    ? capitalizeWords(term.label)
                    : term.label}
                </span>
                <span className="shrink-0 text-xs text-dim">
                  {term.count.toLocaleString("en-US")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TermFilter;
