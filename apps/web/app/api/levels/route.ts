import { currentUserId } from "@project/auth";
import { listLevelsForUser } from "@project/domain";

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
    const { levels, currentLevelId } = await listLevelsForUser(userId);
    return Response.json({
      currentLevelId,
      levels: levels.map(({ status, id, order, title, difficulty, ...content }) =>
        status === "locked"
          ? { id, order, difficulty, status }
          : { id, order, title, difficulty, status, ...content },
      ),
    });
  } catch {
    return Response.json(
      { error: { code: "INTERNAL", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}