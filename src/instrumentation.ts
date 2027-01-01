export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnvironment } = await import("./lib/env");
    validateEnvironment();
    const { startDeletionCleanup } = await import(
      "./lib/auth/deletion-cleanup"
    );
    startDeletionCleanup();
  }
}
