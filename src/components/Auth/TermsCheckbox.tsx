import Link from "next/link";

export default function TermsCheckbox({ error }: { error?: string }) {
  const name = "agreeTerms";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 text-text/60 cursor-pointer">
        <input
          type="checkbox"
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          value="true"
          className="shrink-0 outline-2 outline-primary/30 focus:outline-primary focus:shadow-[0_5px_20px_var(--primary)] transition rounded text-sm cursor-pointer"
        />
        <label htmlFor={name} className="text-sm cursor-pointer">
          I agree to the{" "}
          <Link
            className="text-primary underline"
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
          >
            Terms of Service
          </Link>{" "}
          and have read the{" "}
          <Link
            className="text-primary underline"
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </Link>
          .
        </label>
      </div>
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
