import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="w-full pt-28 pb-16 bg-surface min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-[28px] p-8 border-2 border-on-surface shadow-[4px_4px_0px_#141414] text-center space-y-5">
          <img
            src="/logo.jpg"
            alt="Sandesh AI Logo"
            className="w-16 h-16 rounded-full object-cover border-2 border-on-surface mx-auto"
          />
          <h1 className="font-headline-md text-[26px] font-serif font-bold text-on-surface">
            Session or Page Not Found
          </h1>
          <p className="font-body-md text-secondary">
            The voice link you opened may have expired or is invalid. Return to Sandesh AI to start a new session.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-full bg-primary-container text-white font-label-md border-2 border-on-surface shadow-[2px_2px_0px_#141414]"
          >
            Go to Sandesh AI Home
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
