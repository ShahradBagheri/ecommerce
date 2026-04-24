import type { FC } from "react";
import { useEffect, useRef } from "react";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";
import { Persian as PersianLocale } from "flatpickr/dist/l10n/fa";
import { CalenderIcon } from "../../../icons";

interface InputProps {
  label?: string;
  type?: "text" | "number" | "email" | "password" | "date" | "time" | string;
  id?: string;
  name?: string;
  placeholder?: string;
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  min?: string;
  max?: string;
  step?: number;
  disabled?: boolean;
  required?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string;
  datePickerLocale?: "default" | "fa";
}

const Input: FC<InputProps> = ({
  label,
  type = "text",
  id,
  name,
  placeholder,
  value,
  onChange,
  className = "",
  min,
  max,
  step,
  disabled = false,
  required = false,
  success = false,
  error = false,
  hint,
  datePickerLocale = "default",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (type !== "date" || !inputRef.current) return;

    const picker = flatpickr(inputRef.current, {
      dateFormat: "Y-m-d",
      defaultDate: value ? String(value) : undefined,
      allowInput: true,
      locale: datePickerLocale === "fa" ? PersianLocale : undefined,
      onChange: (selectedDates) => {
        if (!onChange || !inputRef.current) return;

        const event = {
          target: {
            name,
            value: inputRef.current.value,
          },
        } as React.ChangeEvent<HTMLInputElement>;

        onChange(event);
      },
    });

    return () => {
      if (!Array.isArray(picker)) {
        picker.destroy();
      }
    };
  }, [type, value, onChange, name]);

  let inputClasses = ` h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3  dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 ${className}`;

  if (disabled) {
    inputClasses += ` text-gray-500 border-gray-300 opacity-40 bg-gray-100 cursor-not-allowed dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 opacity-40`;
  } else if (error) {
    inputClasses += `  border-error-500 focus:border-error-300 focus:ring-error-500/20 dark:text-error-400 dark:border-error-500 dark:focus:border-error-800`;
  } else if (success) {
    inputClasses += `  border-success-500 focus:border-success-300 focus:ring-success-500/20 dark:text-success-400 dark:border-success-500 dark:focus:border-success-800`;
  } else {
    inputClasses += ` bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:text-white/90  dark:focus:border-brand-800`;
  }

  return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={id}
            className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={type === "date" ? inputRef : undefined}
            type={type === "date" ? "text" : type}
            id={id}
            name={name}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            required={required}
            className={inputClasses}
          />

          {type === "date" && (
            <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 dark:text-gray-500 pointer-events-none">
              <CalenderIcon className="w-4 h-4" />
            </span>
          )}

          {hint && (
            <p
              className={`mt-1.5 text-xs ${
                error
                  ? "text-error-500"
                  : success
                  ? "text-success-500"
                  : "text-gray-500"
              }`}
            >
              {hint}
            </p>
          )}
        </div>
      </div>
  );
};

export default Input;
