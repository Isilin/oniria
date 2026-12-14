import type { Ref } from 'react';
import { Link as RouterLink, type LinkProps } from 'react-router';

type Props = Omit<LinkProps, 'to'> & {
  href: string;
  ref?: Ref<HTMLAnchorElement>;
};

/**
 * Lien interne, avec l'API de `next/link` (`href`) : les composants MUI
 * l'utilisent tel quel (`component={Link} href="/…"`).
 */
const Link = ({ href, ...props }: Props) => <RouterLink to={href} {...props} />;

export default Link;
