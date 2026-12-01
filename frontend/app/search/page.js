import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { SearchForm } from '@/components/search/SearchForm';

export const metadata = {
  title: 'Plan & Optimize Flight Journey',
  description: 'Search and optimize flights with nearby airports, flexible dates, and multi-city route permutations on AI FlightWise.',
};

export default function SearchPage() {
  return (
    <>
      <Navbar />
      <div className="flex-1 bg-[var(--fw-bg)]">
        <main id="main-content" className="container-page max-w-[1440px] py-8 md:py-12">
          <div className="mb-8">
            <h1 className="font-display text-[28px] leading-[1.15] font-medium tracking-[-0.01em] text-[var(--fw-text-primary)]">
              Flight search
            </h1>
            <p className="mt-1 text-[14px] leading-5 text-[var(--fw-text-secondary)]">
              Configure origin hub, multi-city destinations, date window, and INR budget
            </p>
          </div>
          <SearchForm />
        </main>
      </div>
      <Footer />
    </>
  );
}
