export async function GET() {
  return Response.json(
    { error: "La gestion des membres est temporairement désactivée." },
    { status: 503 },
  );
}

export async function POST() {
  return Response.json(
    { error: "La gestion des membres est temporairement désactivée." },
    { status: 503 },
  );
}
