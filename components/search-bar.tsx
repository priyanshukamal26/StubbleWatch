"use client";

// Place and Coordinate Search Bar
// Enforces search-on-submit to respect Nominatim 1 req/sec usage policy (SPEC FR-6, ARCHITECTURE §2).
// Design reference: docs/FRONTEND_DESIGN.md §4

import { useState } from "react";
import type { GeocodeResult } from "@/lib/geocode";

interface SearchBarProps {
  onLocationFound: (result: GeocodeResult) => void;
  className?: string;
}

export default function SearchBar({ onLocationFound, className = "" }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery || query).trim();
    if (!q) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `Location search failed (HTTP ${res.status})`);
      }

      if (data.result) {
        onLocationFound(data.result);
      } else {
        setError(`No location found matching '${q}'.`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setError(null);
  };

  return (
    <div className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch();
        }}
        className="flex items-center gap-1.5"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search district, tehsil, or lat,lng (e.g. Ludhiana or 30.9, 75.85)..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] shadow-2xs placeholder:text-slate-400 focus:border-brand-500 focus:outline-hidden focus:ring-1 focus:ring-brand-500"
          />
          {/* Search Icon */}
          <span className="absolute inset-y-0 left-2.5 flex items-center pointer-events-none text-slate-400 text-xs">
            🔍
          </span>
          {/* Clear button */}
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs hover:bg-brand-700 disabled:opacity-40 transition-colors cursor-pointer flex items-center gap-1"
        >
          {loading ? (
            <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin inline-block" />
          ) : (
            "Search"
          )}
        </button>
      </form>

      {/* Error or Rate Limit Alert */}
      {error && (
        <div
          role="alert"
          className="absolute top-full left-0 right-0 mt-1.5 rounded-md bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-900 p-2 text-[11px] text-red-700 dark:text-red-300 z-30 shadow-md flex items-center justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

