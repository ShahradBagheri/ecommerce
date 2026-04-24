import { useState, useRef, useEffect } from "react";
import { ChevronDownIcon, CheckLineIcon } from "../../icons";

export interface ComboboxOption {
  value: string | number;
  label: string;
  secondary?: string;
}

interface ComboboxProps {
  label?: string;
  value: string | number | undefined;
  options: ComboboxOption[];
  onChange: (value: string | number | undefined) => void;
  placeholder?: string;
  noOptionsText?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  allowEmpty?: boolean;
  emptyOptionLabel?: string;
}

const Combobox: React.FC<ComboboxProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = "Select option",
  noOptionsText = "No options found",
  className = "",
  disabled = false,
  required = false,
  allowEmpty = false,
  emptyOptionLabel = "None",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (option.secondary ? option.secondary.toLowerCase().includes(searchTerm.toLowerCase()) : false)
  );

  const selectedOption = value !== undefined ? options.find((option) => option.value === value) : undefined;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option: ComboboxOption) => {
    onChange(option.value);
    setIsOpen(false);
    setSearchTerm("");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (!isOpen) setIsOpen(true);
  };

  const handleInputFocus = () => {
    if (!disabled) {
      setIsOpen(true);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2 block">{label}</label>}
      <div ref={containerRef} className="relative">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={isOpen ? searchTerm : (selectedOption?.label || "")}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            placeholder={selectedOption ? "" : placeholder}
            disabled={disabled}
            required={required}
            className={`w-full h-11 rounded-lg border appearance-none px-4 pr-10 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
          />
          <button
            type="button"
            onClick={() => {
              if (!disabled) {
                setIsOpen(!isOpen);
                if (!isOpen) inputRef.current?.focus();
              }
            }}
            disabled={disabled}
            className={`absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            <ChevronDownIcon className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
        </div>

          {isOpen && (
            <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto focus:border-brand-300 focus:ring-brand-500/20 dark:focus:border-brand-800">

            {filteredOptions.length === 0 && !allowEmpty ? (
              <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{noOptionsText}</div>
            ) : (
              <>
                {allowEmpty && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(undefined);
                      setIsOpen(false);
                      setSearchTerm("");
                    }}
                    className={`w-full px-4 py-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${
                      value === undefined ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300" : "text-gray-900 dark:text-white"
                    }`}
                  >
                    <div>
                      <div className="font-medium">{emptyOptionLabel}</div>
                    </div>
                    {value === undefined && (
                      <CheckLineIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </button>
                )}
                {filteredOptions.map((option) => (
                  <button
                    key={`${option.value}`}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={`w-full px-4 py-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${
                      option.value === value ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300" : "text-gray-900 dark:text-white"
                    }`}
                  >
                    <div>
                      <div className="font-medium">{option.label}</div>
                      {option.secondary && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">{option.secondary}</div>
                      )}
                    </div>
                    {option.value === value && (
                      <CheckLineIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Combobox;