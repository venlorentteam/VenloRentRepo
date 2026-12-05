import React, { useState } from "react";
import "./SearchBar.css";
import { FiSearch } from "react-icons/fi";
import { IoSend } from "react-icons/io5"; // For message mode

const SearchBar = ({ 
  placeholder = "Search...", 
  onSearch,
  mode = "search", // 'search' or 'message'
  disabled = false
}) => {
  const [query, setQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    if (onSearch && mode === "search") {
      onSearch(value);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!query.trim() || !onSearch || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await onSearch(query);
      // Message composers return false when persistence fails, preserving the
      // user's text so they can retry instead of having to type it again.
      if (mode === "message" && result !== false) {
        setQuery("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className={`search-bar ${mode === "message" ? "message-mode" : ""}`}>
      <input
        type="text"
        className="search-input"
        placeholder={placeholder}
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyPress}
        disabled={disabled || isSubmitting}
        aria-label={mode === "message" ? "Type a message" : "Search"}
      />
      <button 
        className="search-button" 
        onClick={handleSubmit}
        disabled={disabled || isSubmitting || (mode === "message" && !query.trim())}
        aria-label={mode === "message" ? "Send message" : "Search"}
      >
        {mode === "message" ? <IoSend /> : <FiSearch />}
      </button>
    </div>
  );
};

export default SearchBar;
