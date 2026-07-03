// Top of hooks.server.ts
process.on("uncaughtException", (err) => {
  console.error("=== UNCAUGHT EXCEPTION ===");
  console.error(err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("=== UNHANDLED REJECTION ===");
  console.error(reason);
});

import type { Handle, HandleServerError } from "@sveltejs/kit";

// Log immediately on module load
console.log("=== hooks.server.ts loaded ===");

// Wrap everything to catch import-time errors
let handleImpl: Handle;
let handleErrorImpl: HandleServerError;

try {
  // Your normal imports that might fail
  // (Move any DB imports here if they were top-level)

  handleImpl = async ({ event, resolve }) => {
    const response = await resolve(event);
    if (response.status >= 500) {
      console.error(`[${response.status}] ${event.request.method} ${event.url.pathname}`);
    }
    return response;
  };

  handleErrorImpl = ({ error, event, status, message }) => {
    const err = error as Error;
    console.error("=== SvelteKit Server Error ===");
    console.error(`Status: ${status}`);
    console.error(`Route: ${event.route?.id ?? event.url.pathname}`);
    console.error(`Error:`, error);
    if (err?.stack) console.error(err.stack);
    return { message: "Internal server error" };
  };

} catch (e) {
  console.error("=== CRITICAL: hooks.server.ts failed to load ===", e);
  throw e;
}

export const handle = handleImpl!;
export const handleError = handleErrorImpl!;