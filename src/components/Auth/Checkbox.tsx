import { motion } from "framer-motion";

type CheckBoxProps = {
  children: React.ReactNode;
  name: string;
  error?: string;
};

const Checkbox = ({ children, name, error }: CheckBoxProps) => {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 text-text/60 cursor-pointer">
        <motion.input
          whileFocus={{
            boxShadow: "0px 5px 20px rgba(187, 134, 252)",
          }}
          type="checkbox"
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          value="true"
          className="outline-2 outline-primary/30 focus:outline-primary transition-colors rounded text-sm   cursor-pointer "
        />
        <label htmlFor={name} className="text-sm cursor-pointer">
          {children}
        </label>
      </div>
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default Checkbox;
