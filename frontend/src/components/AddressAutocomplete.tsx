import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin } from "lucide-react";

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  cityHint?: string;
  inputClassName?: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
}

export default function AddressAutocomplete({
  value,
  onChange,
  placeholder = "Start typing your street, area, or landmark...",
  required = false,
  cityHint,
  inputClassName = "w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100",
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const skipNextFetch = useRef(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    const query = value.trim();
    if (query.length < 4) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const q = cityHint && !query.toLowerCase().includes(cityHint.toLowerCase())
          ? `${query}, ${cityHint}`
          : query;
        const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`;
        const resp = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!resp.ok) return;
        const data = (await resp.json()) as NominatimResult[];
        setSuggestions(data);
        setOpen(data.length > 0);
      } catch {
        // Ignore abort / network errors silently
      } finally {
        setSearching(false);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, cityHint]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
          const resp = await fetch(url, {
            headers: { Accept: "application/json" },
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.display_name) {
              skipNextFetch.current = true;
              onChange(data.display_name);
              setOpen(false);
            }
          }
        } catch {
          // ignore
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  return (
    <div ref={containerRef} className="relative flex-1">
      <div className="relative">
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          className={inputClassName}
        />
        <button
          type="button"
          onClick={useCurrentLocation}
          title="Use current GPS location"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-orange-50 hover:text-orange-600"
        >
          {locating || searching ? (
            <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
        </button>
      </div>

      {open && suggestions.length > 0 && (
        <ul className="animate-fade-up absolute z-50 mt-1.5 max-h-52 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {suggestions.map((item) => (
            <li key={item.place_id}>
              <button
                type="button"
                onClick={() => {
                  skipNextFetch.current = true;
                  onChange(item.display_name);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-700 transition hover:bg-orange-50 hover:text-orange-800"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-500" />
                <span className="line-clamp-2">{item.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
