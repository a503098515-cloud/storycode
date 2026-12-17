import { currentUserId } from "@project/auth";
import { getLevelForUser, getUser } from "@project/domain";
import { AppearanceSettings } from "@/components/AppearanceSettings";
import { LevelList } from "@/components/LevelList";
import { SignOutButton } from "@/components/SignOutButton";
import { StoryCodeLogo } from "@/components/StoryCodeLogo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LevelPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");

  const user = await getUser(userId);
  if (!user) redirect("/login");

  const { levelId } = await params;
  const level = await getLevelForUser(userId, levelId);
  if (!level) notFound();

  return (
    <main className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <StoryCodeLogo className="text-xl font-bold tracking-tight text-neutral-900" />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <nav aria-label="Account" className="flex items-center gap-3">
            <Link href="/" className="text-sm font-medium text-neutral-600 hover:text-neutral-900">
              Home
            </Link>
            <Link
              href="/profile"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Profile
            </Link>
            <SignOutButton />
          </nav>
          <AppearanceSettings />
        </div>
      </header>
      <LevelList levelId={level.id} />
    </main>
  );
}