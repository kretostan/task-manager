"use client";
import { motion } from "framer-motion";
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
  className,
  error,
  autoComplete,
  ...props
}: FormFieldProps) => {
  const [showPassword, setShowPassword] = useState<{
    password: boolean;
    confirmPassword: boolean;
  }>({
    password: false,
    confirmPassword: false,
  });

  if (textarea) {
    return (
      <div className={`${isPassword && "relative"} flex flex-col gap-2 w-full`}>
        <label htmlFor={name} className="text-text/60 text-sm">
          {children}
        </label>
        <motion.textarea
          whileFocus={{
            boxShadow: "0px 5px 20px rgba(187, 134, 252)",
          }}
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          placeholder={placeholder}
          className="bg-background px-4 py-3 min-h-[45px] max-h-[200px] outline outline-primary/30 focus:outline-primary transition-colors rounded-lg text-white"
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
    <div
      className={`${isPassword && "relative"} flex flex-col gap-2 w-full ${className}`}
    >
      <label htmlFor={name} className="text-text/60 text-sm">
        {children}
      </label>
      <motion.input
        whileFocus={{
          boxShadow: "0px 5px 20px rgba(187, 134, 252)",
        }}
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        type={!isPassword ? type : showPassword.password ? "text" : type}
        {...props}
        placeholder={placeholder}
        autoComplete={autoComplete ?? (isPassword ? "new-password" : "off")}
        className="bg-background px-4 py-3 outline outline-primary/30 focus:outline-primary transition-colors rounded-lg text-white"
      />
      {isPassword && (
        <button
          type="button"
          className="show-pass"
          onClick={() =>
            setShowPassword((prevState) => {
              return { ...prevState, password: !prevState.password };
            })
          }
        >
          {!showPassword.password ? "👁️" : "🙈"}
        </button>
      )}
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default FormField;
