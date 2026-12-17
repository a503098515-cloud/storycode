import { currentUserId } from "@project/auth"
import { getUserProfile } from "@project/domain"
import { redirect } from "next/navigation"
import Link from "next/link"
import { AppearanceSettings } from "@/components/AppearanceSettings"

export default async function Profile() {
    const userId = await currentUserId();

    if (!userId) {
        redirect("/login");
    }

    const user = await getUserProfile(userId);

    if (!user) {
        redirect("/login");
    }

    const email = user.email ?? user.oauthAccounts.find((account) => account.email)?.email;
    const signInMethods = [
        ...(user.hasPassword ? ["Username and password"] : []),
        ...user.oauthAccounts.map(({ provider }) =>
            provider === "google"
                ? "Google"
                : provider === "github"
                  ? "GitHub"
                  : provider
        ),
    ];
    const uniqueSignInMethods = [...new Set(signInMethods)];

    return (
        <>
        <header className="mb-4 flex items-center justify-between gap-4">
            <Link
                href="/"
                className="inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
            >
                Back to home
            </Link>
            <AppearanceSettings />
        </header>
        <section className="rounded-lg border border-neutral-200 p-6">
            <h2 className="text-lg font-semibold">Profile</h2>
            <dl className="mt-2 space-y-2 text-sm text-neutral-600">
                <div>
                    <dt className="font-semibold">Name</dt>
                    <dd>{user.name}</dd>
                </div>
                {user.username && (
                    <div>
                        <dt className="font-semibold">Username</dt>
                        <dd>{user.username}</dd>
                    </div>
                )}
                {email && (
                    <div>
                        <dt className="font-semibold">Email</dt>
                        <dd>{email}</dd>
                    </div>
                )}
                <div>
                    <dt className="font-semibold">Sign-in methods</dt>
                    <dd>
                        {uniqueSignInMethods.length
                            ? uniqueSignInMethods.join(", ")
                            : "None listed"}
                    </dd>
                </div>
                <div>
                    <dt className="font-semibold">Current Level</dt>
                    <dd>{user.currentLevelId ?? "Not Set"}</dd>
                </div>
            </dl>
        </section>
        </>
    );
}