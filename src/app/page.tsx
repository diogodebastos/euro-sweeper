import EuroSweeper from '@/components/eurosweeper';
import SiteFooter from '@/components/site-footer';

export default function Home() {
  return (
    <main className="flex h-dvh flex-col items-center px-2 pt-2 pb-1 sm:p-8 md:p-12 overflow-hidden">
      <div className="w-full max-w-7xl flex flex-col flex-1 min-h-0">
        <EuroSweeper />
      </div>
      <SiteFooter page="game" />
    </main>
  );
}
