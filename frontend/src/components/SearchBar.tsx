import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
  initialQuery: string;
  onEdit: () => void;
  onSearch: (query: string) => void;
  onSuggestionClick?: (query: string) => void;
}

const SUGGESTIONS = ['Dolo 650', 'Crocin', 'Azithral', 'Combiflam', 'Pan D', 'Montek LC'];

export default function SearchBar({ onSearch, onSuggestionClick, initialQuery, onEdit }: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [showSuggestions, setShowSuggestions] = useState(!initialQuery);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      onSearch(query);
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [query, onSearch]);

  const handleSuggestion = useCallback((name: string) => {
    onEdit();
    setQuery(name);
    setShowSuggestions(false);
    if (onSuggestionClick) onSuggestionClick(name);
  }, [onEdit, onSuggestionClick]);

  return (
    <div className="search-container">
      <div className="search-input-wrapper">
        <input
          type="text"
          className="search-input"
          aria-label="Search medicines"
          placeholder="Search medicines — Dolo 650, Crocin, Azithral, Pan D..."
          value={query}
          onChange={(e) => {
            onEdit();
            setQuery(e.target.value);
            setShowSuggestions(!e.target.value);
          }}
        />
        <Search className="search-icon" size={20} />
      </div>

      {showSuggestions && !query && (
        <div className="suggestion-pills" style={{ marginTop: '1rem' }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion-pill" onClick={() => handleSuggestion(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
