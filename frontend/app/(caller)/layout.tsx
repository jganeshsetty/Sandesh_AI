import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Sandesh AI • Voice Call",
  description: "Private voice call with Sandesh AI assistant",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function CallerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-surface text-on-surface flex flex-col">
      {children}
    </div>
  );
}
