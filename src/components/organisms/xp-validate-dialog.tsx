import {
  Amounts,
  planValidation,
  POOLS,
  Scope,
  SCOPE_BY_KEY,
  ScopeSplits,
  sum,
  XpSummary,
} from '@/lib/rules/xp';
import { formatAmounts } from '@/lib/sheet/display';
import { Alert, Box, DialogContentText, Typography } from '@mui/material';
import { useState } from 'react';
import ActionDialog from '../molecules/_shared/action-dialog';
import { AmountsFields } from './xp-dialogs';

interface Props {
  open: boolean;
  onClose: () => void;
  xp: XpSummary;
  onSubmit: (splits?: ScopeSplits) => Promise<boolean>;
}

/**
 * Valider la fiche (création ou reset) : la répartition proposée se modifie
 * pour chaque partie que plusieurs catégories d'XP peuvent payer. Avec une
 * seule catégorie disponible, il n'y a rien à choisir : le total suffit.
 */
const XpValidateDialog = ({ open, onClose, xp, onSubmit }: Props) => {
  // Rien tant que la répartition proposée n'a pas été touchée.
  const [chosen, setChosen] = useState<ScopeSplits>();
  const plan = planValidation(xp, chosen);
  const due = plan.dues.reduce((total, d) => total + d.amount, 0);

  const payable = (scope: Scope) =>
    SCOPE_BY_KEY[scope].pools.filter((pool) => xp.left[pool] > 0);
  const choices = plan.dues.some((d) => payable(d.scope).length > 1);

  /** Ce que les autres parties laissent à celle-ci, au plus. */
  const maxFor = (scope: Scope) =>
    Object.fromEntries(
      POOLS.map(({ key }) => [
        key,
        Math.max(0, xp.left[key] - plan.total[key] + plan.splits[scope][key]),
      ]),
    ) as Amounts;

  const close = () => {
    setChosen(undefined);
    onClose();
  };

  return (
    <ActionDialog
      open={open}
      onClose={close}
      title="Valider la fiche ?"
      confirmLabel={due > 0 ? `Dépenser ${due} XP` : 'Valider'}
      confirmDisabled={!!plan.error}
      onConfirm={async () => {
        if (await onSubmit(chosen)) close();
      }}
      maxWidth="sm"
      fullWidth={choices}
    >
      <DialogContentText>
        {due > 0
          ? `${due} XP seront dépensés (${formatAmounts(plan.total)}).`
          : 'Aucune XP à dépenser.'}{' '}
        Ensuite, {xp.unlocked.map((s) => SCOPE_BY_KEY[s].label).join(', ')} ne
        se modifiera plus librement : chaque amélioration sera un achat, et seul
        le MJ pourra baisser ou retirer ce qui a été acquis.
      </DialogContentText>
      {choices &&
        plan.dues.map(({ scope, label, amount }) => {
          const pools = payable(scope);
          const split = plan.splits[scope];
          return (
            <Box
              key={scope}
              component="fieldset"
              sx={{ m: 0, mt: 2, p: 0, border: 0, minWidth: 0 }}
            >
              <Typography variant="subtitle2" component="legend" sx={{ p: 0 }}>
                {label} : {amount} XP
                {pools.length > 1
                  ? sum(split) !== amount && ` (${sum(split)} répartis)`
                  : `, payés en ${formatAmounts(split)}`}
              </Typography>
              {pools.length > 1 && (
                <AmountsFields
                  value={split}
                  onChange={(value) =>
                    setChosen({ ...plan.splits, [scope]: value })
                  }
                  allowed={pools}
                  balance={maxFor(scope)}
                  balanceLabel="max"
                />
              )}
            </Box>
          );
        })}
      {plan.error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {plan.error}
        </Alert>
      )}
    </ActionDialog>
  );
};

export default XpValidateDialog;
