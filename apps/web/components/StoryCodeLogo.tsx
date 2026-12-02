import Link from "next/link";

export function StoryCodeLogo({ className }: { className: string }) {
  return (
    <Link href="/" className={className}>
      <span aria-hidden="true" className="mr-1 text-indigo-600">{"</>"}</span>
      Story<span className="text-indigo-600">Code</span>
    </Link>
  );
}