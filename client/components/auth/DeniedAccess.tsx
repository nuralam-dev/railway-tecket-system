// CMP-07: Stitch UI-03 denial panel; reveals no resource or ownership details.
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function DeniedAccess({ home }: { home: string }) {
  return <main className="mx-auto max-w-md space-y-4 px-4 py-16">
    <h1 className="text-2xl font-semibold">You don&apos;t have access to this page</h1>
    <p className="text-muted-foreground">This page is unavailable for your account.</p>
    <div className="flex flex-wrap gap-3">
      <Button asChild><Link href={home}>Go to your home</Link></Button>
      <Button variant="outline" asChild><Link href="/">Back to search</Link></Button>
    </div>
  </main>;
}
