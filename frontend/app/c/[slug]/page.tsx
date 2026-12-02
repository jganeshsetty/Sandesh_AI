"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function IntakeSlugRedirect({
  params,
}: {
  params: { slug: string };
}) {
  const router = useRouter();

  useEffect(() => {
    if (params.slug) {
      router.replace(`/call/${encodeURIComponent(params.slug)}`);
    }
  }, [params.slug, router]);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
      <div className="p-6 rounded-2xl bg-surface-container-lowest border border-[#E6E6E2] shadow-sm">
        <p className="font-label-md text-secondary">Connecting to call...</p>
      </div>
    </div>
  );
}
