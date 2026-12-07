"use client";
const ErrorPage = ({ reset }: { reset: () => void }) => {
  return (
    <div className="flex flex-col items-center gap-10 py-18 w-full">
      <div className="flex flex-col items-center gap-8 max-w-[700px] text-5xl text-center">
        <h1 className="font-bold">Something went wrong</h1>
        <p className="text-text/70 text-xl">
          We couldn&apos;t load this page. Please try again.
        </p>
      </div>
      <button
        type="button"
        onClick={reset}
        className="px-8 py-4 bg-primary rounded-xl cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
};

export default ErrorPage;
