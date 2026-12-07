import { NextResponse } from "next/server";

// Authentication middleware is intentionally disabled during the temporary
// public preview. Protected data APIs remain disabled until auth is restored.
export function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
