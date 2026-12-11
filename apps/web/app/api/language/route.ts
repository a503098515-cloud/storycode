// PUT /api/language — saves the player's challenge language on their account.
import { currentUserId } from "@project/auth";
import { SetLanguage, setLanguage } from "@project/domain";
import { log } from "@project/log";

export const dynamic = "force-dynamic";

export async function PUT(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json({ error: { code: "UNAUTHENTICATED", message: "Sign in first" } }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: { code: "BAD_JSON", message: "Body must be valid JSON" } }, { status: 400 });
  }

  const parsed = SetLanguage.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Choose Python or JavaScript" } },
      { status: 400 }
    );
  }

  try {
    return Response.json(await setLanguage(userId, parsed.data.language));
  } catch (err) {
    log.error({ err, userId }, "Failed to save language");
    return Response.json({ error: { code: "INTERNAL", message: "Something went wrong" } }, { status: 500 });
  }
}
