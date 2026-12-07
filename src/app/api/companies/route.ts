const disabled = () =>
  Response.json(
    { error: "La création d'entreprise est temporairement désactivée pendant la suspension de l'authentification." },
    { status: 503 },
  );

export async function GET() {
  return disabled();
}

export async function POST() {
  return disabled();
}
