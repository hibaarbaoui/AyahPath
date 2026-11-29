import { createStart } from "@tanstack/react-start";
import { authMiddleware, requestContextMiddleware } from "@/lib/auth-middleware";

// Every server function and server route gets `context.getDb()`; server functions also send the visitor's token.
export const startInstance = createStart(() => ({
  requestMiddleware: [requestContextMiddleware],
  functionMiddleware: [authMiddleware],
}));
