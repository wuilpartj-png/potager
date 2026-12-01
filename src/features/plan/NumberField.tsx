import { useEffect, useId, useState } from 'react';
import { formatMeters, parseDecimal } from '../../ui/format.ts';

interface Props {
  label: string;
  value: number;
  unit: string;
  decimals?: number;
  /** Smallest value accepted. */
  min?: number;
  onCommit: (value: number) => void;
}

/**
 * A number typed the French way ("6,40"), saved when leaving the field or with Enter.
 * A wrong value is put back as it was.
 */
export function NumberField({ label, value, unit, decimals = 2, min = Number.NEGATIVE_INFINITY, onCommit }: Props) {
  const id = useId();
  const [text, setText] = useState(formatMeters(value, decimals));
  useEffect(() => setText(formatMeters(value, decimals)), [value, decimals]);

  function commit() {
    const next = parseDecimal(text);
    if (next !== null && next >= min && Math.abs(next - value) > 10 ** -(decimals + 1)) onCommit(next);
    else setText(formatMeters(value, decimals));
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="field__with-unit">
        <input
          id={id}
          className="input"
          inputMode="decimal"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => event.key === 'Enter' && commit()}
        />
        <span>{unit}</span>
      </span>
    </div>
  );
}
