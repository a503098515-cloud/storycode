import { currentUserId } from "@project/auth";
import { getUser, listLevelsWithStages } from "@project/domain";
import { log } from "@project/log";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in first" } },
      { status: 401 }
    );
  }

  try {
    const [levels, user] = await Promise.all([listLevelsWithStages(userId), getUser(userId)]);
    return Response.json({ levels, language: user?.language ?? "python" });
  } catch (err) {
    log.error({ err, userId }, "Failed to list levels");
    return Response.json(
      { error: { code: "INTERNAL", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
