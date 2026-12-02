"use client";

// Place and Coordinate Search Bar
// Enforces search-on-submit to respect Nominatim 1 req/sec usage policy (SPEC FR-6, ARCHITECTURE §2).
// Design reference: docs/FRONTEND_DESIGN.md §4

import { useState } from "react";
import { Search, X } from "lucide-react";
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
            className="w-full rounded-xs border border-slate-300 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-[#1F7A74] focus:outline-hidden"
          />
          {/* Search Icon */}
          <span className="absolute inset-y-0 left-2.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
          </span>
          {/* Clear button */}
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search query"
              className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded-xs bg-[#1F7A74] hover:bg-[#1A625D] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center gap-1"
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
          className="absolute top-full left-0 right-0 mt-1.5 rounded-xs bg-red-50 border border-red-200 p-2 text-[11px] text-red-800 z-30 shadow-md flex items-center justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss search error"
            className="ml-2 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      )}
    </div>
  );
}

