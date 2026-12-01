import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { DashboardContent } from '@/components/dashboard/DashboardContent';

export const metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <>
      <Navbar />
      <div className="flex-1 bg-[var(--fw-bg)]">
        <main id="main-content" className="container-page max-w-[1440px] py-8 md:py-12">
          <ProtectedRoute>
            <DashboardContent />
          </ProtectedRoute>
        </main>
      </div>
      <Footer />
    </>
  );
}
