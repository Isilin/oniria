import EditIcon from '@mui/icons-material/Edit';
import { STRING_MAX, TEXT_MAX } from '@/lib/sheet/fields';
import { MEDIA, MOTION } from '@/theme/theme';
import { TextField, Typography, TypographyProps } from '@mui/material';
import { KeyboardEvent, ReactNode, useId, useState } from 'react';
import Written from './written';

export type EditableValue = string | number | null | undefined;

interface Props {
  value: EditableValue;
  onChange?: (value: string) => void;
  type?: 'text' | 'number' | 'multiline';
  placeholder?: string;
  /**
   * Signe à toucher à la place d'une case vide modifiable (ex. un « + »
   * entouré) : il se suffit, sans crayon ni souligné.
   */
  emptyMark?: ReactNode;
  /** Si faux, la valeur est affichée en lecture seule. */
  editable?: boolean;
  /** Affichage (ex. chiffres romains) quand le champ n'est pas en édition. */
  display?: string;
  minWidth?: number;
  fullWidth?: boolean;
  /**
   * Seul dans sa case de tableau : le crayon s'affiche par-dessus la marge
   * sans réserver de place, sinon il passe à la ligne dans une colonne
   * étroite et grandit toute la rangée. Rien ne doit suivre la valeur.
   */
  inCell?: boolean;
  /**
   * Longueur maximale. Par défaut, celle que le serveur accepte : un champ
   * court (200) sur une ligne, un texte sur plusieurs.
   */
  maxLength?: number;
  /** Propositions pendant la saisie ; on peut toujours écrire autre chose. */
  suggestions?: string[];
  'aria-label'?: string;
  /**
   * Style du texte affiché. Par défaut `hand` : ce que le joueur écrit est
   * manuscrit, à l'encre bleue (voir DESIGN.md).
   */
  variant?: TypographyProps['variant'];
}

const EditableField = ({
  value,
  onChange,
  type = 'text',
  placeholder = '-',
  emptyMark,
  editable = true,
  display,
  minWidth,
  fullWidth,
  inCell = false,
  maxLength,
  suggestions = [],
  'aria-label': ariaLabel,
  variant = 'hand',
}: Props) => {
  const asString = value === null || value === undefined ? '' : `${value}`;
  // Brouillon pendant l'édition ; null = on affiche la valeur reçue, qui
  // reste donc à jour si elle change ailleurs (recalcul, autre onglet…).
  const [draft, setDraft] = useState<string | null>(null);
  const listId = useId();
  const focused = draft !== null;
  const currentValue = draft ?? asString;
  const setFocused = (on: boolean) => setDraft(on ? asString : null);
  const setCurrentValue = setDraft;

  const commit = () => {
    if (draft !== null && draft !== asString) onChange?.(draft);
    setDraft(null);
  };

  const cancel = () => setDraft(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') cancel();
    if (e.key === 'Enter' && (type !== 'multiline' || e.ctrlKey)) commit();
  };

  const shown = display ?? (asString || placeholder);
  const handwritten = variant === 'hand';
  // L'encre bleue pour ce qui est écrit ; le tiret d'une case vide reste pâle.
  const ink = !asString
    ? 'text.secondary'
    : variant === 'inherit'
      ? 'inherit'
      : handwritten
        ? 'primary.main'
        : 'text.primary';

  if (!editable) {
    return (
      <Typography
        variant={variant}
        component="span"
        sx={{
          color: ink,
          whiteSpace: type === 'multiline' ? 'pre-line' : undefined,
          // Un mot sans fin (une adresse, un nom collé) passe à la ligne au
          // lieu de déborder, même dans une rangée « libellé : valeur » ; un
          // tableau garde sa largeur et défile.
          overflowWrap: 'break-word',
          maxWidth: '100%',
        }}
      >
        <Written value={shown}>{shown}</Written>
      </Typography>
    );
  }

  if (!focused) {
    // Au repos, une valeur modifiable se lit comme du texte : le crayon et le
    // souligné n'apparaissent qu'au survol ou au focus. Tab passe d'une
    // valeur à l'autre ; Entrée ou Espace ouvre l'édition.
    const mark = asString ? undefined : emptyMark;
    return (
      <Typography
        variant={variant}
        component="span"
        role="button"
        tabIndex={0}
        aria-label={ariaLabel ? `Modifier ${ariaLabel}` : undefined}
        onClick={() => setFocused(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFocused(true);
          }
        }}
        sx={{
          color: ink,
          cursor: 'pointer',
          position: inCell ? 'relative' : undefined,
          borderBottom: mark ? undefined : '1px dashed transparent',
          whiteSpace: type === 'multiline' ? 'pre-line' : undefined,
          overflowWrap: 'break-word',
          maxWidth: '100%',
          '& .edit-mark': {
            opacity: 0,
            position: inCell ? 'absolute' : undefined,
            transition: `opacity ${MOTION.quick}ms ease-out`,
          },
          ':hover, :focus-visible': { borderBottomColor: 'text.secondary' },
          ':hover .edit-mark, :focus-visible .edit-mark': { opacity: 0.7 },
          // Au toucher, pas de crayon : un pointillé discret signale la valeur modifiable.
          '@media (hover: none)': {
            '& .edit-mark': { display: 'none' },
            borderBottom: mark ? undefined : '1px dotted',
            borderBottomColor:
              'color-mix(in srgb, var(--mui-palette-text-secondary) 40%, transparent)',
          },
          // Au doigt, une zone de 44 px autour de la valeur, invisible : « 31 »
          // ou « 38 » se touchent sans viser, sans rien déplacer.
          [MEDIA.touch]: {
            position: 'relative',
            '&::before': {
              content: '""',
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 'max(100%, 44px)',
              height: 'max(100%, 44px)',
              transform: 'translate(-50%, -50%)',
            },
          },
        }}
      >
        <Written value={shown}>{mark ?? shown}</Written>
        {!mark && (
          <EditIcon
            className="edit-mark"
            aria-hidden
            sx={{ fontSize: 11, verticalAlign: 'top', ml: 0.25 }}
          />
        )}
      </Typography>
    );
  }

  const field = (
    <TextField
      autoFocus
      value={currentValue}
      onChange={(e) => setCurrentValue(e.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      variant="standard"
      type={type === 'number' ? 'number' : 'text'}
      multiline={type === 'multiline'}
      fullWidth={fullWidth}
      slotProps={{
        htmlInput: {
          'aria-label': ariaLabel,
          list: suggestions.length ? listId : undefined,
          maxLength:
            type === 'number'
              ? undefined
              : (maxLength ?? (type === 'multiline' ? TEXT_MAX : STRING_MAX)),
        },
      }}
      sx={{
        minWidth: minWidth ?? (type === 'number' ? 60 : 120),
        maxWidth: fullWidth ? undefined : 400,
      }}
    />
  );
  if (!suggestions.length) return field;
  return (
    <>
      {field}
      <datalist id={listId}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </>
  );
};

export default EditableField;
