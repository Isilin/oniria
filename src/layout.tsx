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
      <div className={styles.book}>
        {/* La tranche : les marque-pages du MJ (team-sheets-nav.tsx). */}
        <div id="leaf-edge" className={styles.edge} />
        {/* L'autre tranche : ses tables aléatoires (random-tables-nav.tsx). */}
        <div id="leaf-edge-start" className={styles.edgeStart} />
        <div id="leaf" className={styles.leaf}>
          <Header />
          <main className={styles.main}>
            <Outlet />
          </main>
          <Footer />
        </div>
        {/* Le verso de la feuille, quand elle tourne (theme.ts). */}
        <div id="leaf-fold" className={styles.fold} aria-hidden />
        {/* Une feuille volante, glissée par-dessus. */}
        <div id="leaf-over" className={styles.over} />
      </div>
    </div>
    <ScrollRestoration />
  </Providers>
);

export default Layout;
