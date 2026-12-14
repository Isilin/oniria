import SvgDefs from '@/components/atoms/svg-defs';
import Footer from '@/components/organisms/footer';
import Header from '@/components/organisms/header';
import type { Session } from '@/lib/auth-client';
import Providers from '@/providers';
import styles from '@/styles/page.module.css';
import { Outlet, ScrollRestoration } from 'react-router';

/**
 * La mise en page de toutes les pages : en-tête, page, pied. La session est
 * celle envoyée avec la première page (comme le layout de Next, qui ne se
 * relisait pas à chaque navigation).
 */
const Layout = ({ session }: { session: Session | null }) => (
  <Providers session={session}>
    <SvgDefs />
    {/* La feuille posée sur la table : papier, cadre imprimé, lignes. */}
    <div className={styles.page}>
      <div className={styles.leaf}>
        <Header />
        <main className={styles.main}>
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
    <ScrollRestoration />
  </Providers>
);

export default Layout;
