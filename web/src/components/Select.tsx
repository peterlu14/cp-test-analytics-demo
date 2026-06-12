"use client";

interface Props {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}

export default function Select({ label, value, options, onChange }: Props) {
  return (
    <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-[var(--text)] outline-none focus:border-[var(--accent)]"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
