import { useEffect, useState } from 'react';
import { FormDialog } from './FormDialog.tsx';

interface Props {
  open: boolean;
  title: string;
  /** Label of the field. */
  label: string;
  initial?: string | undefined;
  /** Unit shown after the field ("m"). */
  unit?: string | undefined;
  submitLabel?: string | undefined;
  /** Returns an error message to keep the dialog open, or null to close it. */
  onSubmit: (value: string) => string | null | Promise<string | null>;
  onCancel: () => void;
}

/** Asks for one value (a length, a page number, a name) in a modal form. */
export function PromptDialog({ open, title, label, initial = '', unit, submitLabel = 'Valider', onSubmit, onCancel }: Props) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValue(initial);
      setError(null);
    }
  }, [open]); // only on opening

  return (
    <FormDialog
      open={open}
      title={title}
      submitLabel={submitLabel}
      onSubmit={() => void Promise.resolve(onSubmit(value)).then(setError)}
      onCancel={onCancel}
    >
      <label className="field">
        {label}
        <span className="field__with-unit">
          <input
            className="input"
            value={value}
            inputMode={unit ? 'decimal' : undefined}
            aria-invalid={error !== null}
            aria-describedby={error ? 'prompt-error' : undefined}
            onChange={(event) => setValue(event.target.value)}
          />
          {unit && <span>{unit}</span>}
        </span>
      </label>
      {error && (
        <p id="prompt-error" className="field__error">
          {error}
        </p>
      )}
    </FormDialog>
  );
}
