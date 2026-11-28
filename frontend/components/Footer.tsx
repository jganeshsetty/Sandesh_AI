import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full bg-surface-container-low border-t border-[#E6E6E2] py-12 px-6 md:px-12 mt-20">
      <div className="max-w-[1240px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-white font-serif font-bold text-sm">
            सं
          </div>
          <div>
            <p className="font-headline-sm text-headline-sm font-bold text-on-surface">Sandesh AI</p>
            <p className="font-body-sm text-body-sm text-secondary">Voice-First AI Assistant for India • Zero Phone Numbers</p>
          </div>
        </div>
        <div className="flex items-center gap-8 font-label-md text-label-md text-secondary">
          <Link href="/" className="hover:text-primary transition-colors">How it works</Link>
          <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
          <Link href="/call-history" className="hover:text-primary transition-colors">Call History</Link>
          <Link href="/setup" className="hover:text-primary transition-colors">Setup</Link>
        </div>
        <p className="font-body-sm text-body-sm text-secondary">
          © {new Date().getFullYear()} Sandesh AI. Built with IndicBERTv2 & ONNX.
        </p>
      </div>
    </footer>
  );
}
