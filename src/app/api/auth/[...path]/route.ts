const disabled = () =>
  Response.json(
    { error: "L'authentification OmniKès est temporairement désactivée." },
    { status: 503 },
  );

export const GET = disabled;
export const POST = disabled;
export const PUT = disabled;
export const PATCH = disabled;
export const DELETE = disabled;
