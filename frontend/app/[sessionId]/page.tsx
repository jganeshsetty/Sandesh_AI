"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GenericSessionPage({
  params,
}: {
  params: { sessionId: string };
}) {
  const router = useRouter();

  useEffect(() => {
    if (params.sessionId) {
      router.replace(`/call/${params.sessionId}`);
    }
  }, [params.sessionId, router]);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
      <div className="p-6 rounded-2xl bg-surface-container-lowest border border-[#E6E6E2] shadow-sm">
        <p className="font-label-md text-label-md text-secondary">Redirecting to call room...</p>
      </div>
    </div>
  );
}
