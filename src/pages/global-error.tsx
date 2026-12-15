import SvgDefs from '@/components/atoms/svg-defs';
import ErrorNotice from '@/components/organisms/error-notice';
import { SERVER_DOWN } from '@/lib/helpers/swr';
import { createOniriaTheme } from '@/theme/theme';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { useEffect } from 'react';
import styles from '@/styles/page.module.css';

const theme = createOniriaTheme();

/**
 * Le layout lui-même n'a pas pu s'afficher : le plus souvent, la base ne
 * répond pas (la session y est lue à chaque page). Cette page remplace toute
 * l'application, et pose donc elle-même la feuille et son thème, sans rien
 * qui dépende du serveur.
 */
const GlobalError = ({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && 'digest' in error
      ? String(error.digest)
      : undefined;

  return (
    <ThemeProvider theme={theme} defaultMode="dark">
      <CssBaseline />
      <SvgDefs />
      <div className={styles.page}>
        <div className={styles.leaf}>
          <main className={styles.main} style={{ paddingTop: 48 }}>
            <Typography variant="h1" sx={{ textAlign: 'center' }}>
              ONIRIA
            </Typography>
            <ErrorNotice
              title="Le carnet n'a pas pu s'ouvrir"
              headingLevel="h2"
              onRetry={retry}
              digest={digest}
              alert
            >
              {SERVER_DOWN}
            </ErrorNotice>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
};

export default GlobalError;
