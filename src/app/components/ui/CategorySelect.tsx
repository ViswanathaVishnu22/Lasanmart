import { useState, useRef, useEffect } from "react";
import { Search, X, ChevronDown, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { BUSINESS_CATEGORIES, getAllSubcategories, findCategoryBySubcategory } from "../../../data/businessCategories";

interface CategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  required?: boolean;
}

export default function CategorySelect({
  value,
  onChange,
  placeholder = "Search your business category...",
  label,
  error,
  required = false,
}: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter categories and subcategories based on search
  const filteredCategories = BUSINESS_CATEGORIES.map(category => ({
    ...category,
    subcategories: category.subcategories.filter(sub =>
      sub.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter(
    category =>
      category.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      category.subcategories.length > 0
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-expand category if there's a search match
  useEffect(() => {
    if (searchQuery && filteredCategories.length === 1) {
      setExpandedCategory(filteredCategories[0].name);
    } else if (!searchQuery) {
      setExpandedCategory(null);
    }
  }, [searchQuery, filteredCategories]);

  const handleSelect = (subcategory: string) => {
    onChange(subcategory);
    setIsOpen(false);
    setSearchQuery("");
    setExpandedCategory(null);
  };

  const handleClear = () => {
    onChange("");
    setSearchQuery("");
  };

  const toggleCategory = (categoryName: string) => {
    setExpandedCategory(expandedCategory === categoryName ? null : categoryName);
  };

  const currentCategory = value ? findCategoryBySubcategory(value) : null;

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-sm mb-2 text-foreground font-medium">
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />

        <input
          type="text"
          value={isOpen ? searchQuery : value}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={`w-full pl-12 pr-12 py-3.5 bg-input-background border ${
            error ? "border-destructive" : "border-border"
          } rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary transition-all`}
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {value && (
            <button
              onClick={handleClear}
              className="p-1 hover:bg-accent rounded-full transition-colors"
              type="button"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          <ChevronDown
            className={`w-5 h-5 text-muted-foreground transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {currentCategory && value && !isOpen && (
        <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
          <span className="text-primary font-medium">{currentCategory}</span>
          <ChevronRight className="w-3 h-3" />
          <span>{value}</span>
        </p>
      )}

      {error && <p className="text-xs text-destructive mt-1.5">{error}</p>}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-border max-h-96 overflow-y-auto"
          >
            {filteredCategories.length === 0 && (
              <div className="px-4 py-8 text-center">
                <p className="text-muted-foreground text-sm mb-2">No results found</p>
                <button
                  onClick={() => {
                    if (searchQuery.trim()) {
                      handleSelect(searchQuery.trim());
                    }
                  }}
                  className="text-sm text-primary hover:underline font-medium"
                  type="button"
                >
                  Add "{searchQuery}" as custom category
                </button>
              </div>
            )}

            {filteredCategories.map((category, categoryIndex) => (
              <div key={category.name} className="border-b border-border last:border-b-0">
                <button
                  onClick={() => toggleCategory(category.name)}
                  className="w-full px-4 py-3 text-left hover:bg-accent transition-colors flex items-center justify-between font-medium text-sm"
                  type="button"
                >
                  <span className="flex items-center gap-2">
                    <ChevronRight
                      className={`w-4 h-4 transition-transform ${
                        expandedCategory === category.name ? "rotate-90" : ""
                      }`}
                    />
                    {category.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {category.subcategories.length}
                  </span>
                </button>

                <AnimatePresence>
                  {expandedCategory === category.name && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden bg-accent/30"
                    >
                      {category.subcategories.map((subcategory, subIndex) => (
                        <button
                          key={subcategory}
                          onClick={() => handleSelect(subcategory)}
                          className={`w-full px-4 pl-12 py-2.5 text-left hover:bg-accent transition-colors text-sm ${
                            value === subcategory
                              ? "bg-primary/10 text-primary font-medium"
                              : ""
                          }`}
                          type="button"
                        >
                          {subcategory}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}

            {searchQuery && filteredCategories.length > 0 && (
              <div className="border-t border-border">
                <button
                  onClick={() => {
                    if (searchQuery.trim()) {
                      handleSelect(searchQuery.trim());
                    }
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-accent transition-colors flex items-center gap-2 text-sm"
                  type="button"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-primary font-semibold text-xs">+</span>
                  </div>
                  <div>
                    <p className="font-medium">Add custom category</p>
                    <p className="text-xs text-muted-foreground">"{searchQuery}"</p>
                  </div>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
