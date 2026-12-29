"use client";
import { type ChangeEvent, useState } from "react";

type FormFieldProps = {
  children: React.ReactNode;
  name: string;
  type: string;
  placeholder?: string;
  isPassword?: boolean;
  textarea?: boolean;
  className?: string;
  value?: string;
  error?: string;
  autoComplete?: string;
  onChange?: (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => void;
};

const FormField = ({
  children,
  name,
  type,
  placeholder = "",
  isPassword,
  textarea = false,
  className = "",
  error,
  autoComplete,
  ...props
}: FormFieldProps) => {
  const [showPassword, setShowPassword] = useState(false);

  if (textarea) {
    return (
      <div className={`flex flex-col gap-2 min-w-0 w-full ${className}`}>
        <label htmlFor={name} className="text-text/60 text-sm">
          {children}
        </label>
        <textarea
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          placeholder={placeholder}
          className="bg-background px-4 py-3 min-h-[45px] max-h-[200px] outline outline-primary/30 focus:outline-primary focus:shadow-[0_5px_20px_var(--primary)] transition rounded-lg text-white"
          {...props}
        />
        {error && (
          <p id={`${name}-error`} className="text-sm text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-2 min-w-0 w-full ${className}`}>
      <label htmlFor={name} className="text-text/60 text-sm">
        {children}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          type={showPassword ? "text" : type}
          {...props}
          placeholder={placeholder}
          autoComplete={autoComplete ?? (isPassword ? "new-password" : "off")}
          className={`w-full bg-background px-4 py-3 outline outline-primary/30 focus:outline-primary focus:shadow-[0_5px_20px_var(--primary)] transition rounded-lg text-white ${isPassword ? "pr-12" : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-controls={name}
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
        )}
      </div>
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default FormField;
