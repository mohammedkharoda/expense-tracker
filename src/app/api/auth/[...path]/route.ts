import { getAuth, isAuthConfigured } from "@/lib/auth/neon";

function missingAuthConfigResponse() {
  return Response.json(
    {
      error: "Neon Auth is not configured.",
      required: ["NEON_AUTH_BASE_URL", "NEON_AUTH_COOKIE_SECRET"],
    },
    { status: 500 },
  );
}

const handlers = isAuthConfigured() ? getAuth().handler() : null;

export const dynamic = "force-dynamic";

export const GET = handlers?.GET ?? missingAuthConfigResponse;
export const POST = handlers?.POST ?? missingAuthConfigResponse;
export const PUT = handlers?.PUT ?? missingAuthConfigResponse;
export const DELETE = handlers?.DELETE ?? missingAuthConfigResponse;
export const PATCH = handlers?.PATCH ?? missingAuthConfigResponse;
