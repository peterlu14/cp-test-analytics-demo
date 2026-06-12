import { getSummary, getLots, getLotSummary } from "@/lib/data";

export default async function OverviewPage() {
  const [summary, lots, lotSummary] = await Promise.all([
    getSummary(),
    getLots(),
    getLotSummary(),
  ]);

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-lg font-semibold">Overview</h1>
        <p className="text-sm text-[var(--muted)]">
          Synthetic CP test data for {lots.length} lots ·{" "}
          {summary.total_measurements.toLocaleString()} measurements across 7 test items.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card label="Measurements" value={summary.total_measurements.toLocaleString()} />
        <Card
          label="Overall fail rate"
          value={`${(summary.overall_fail_rate * 100).toFixed(2)}%`}
        />
        <Card label="Min Cpk" value={summary.min_cpk.toFixed(3)} warn={summary.min_cpk < 1.0} />
        <Card
          label="Validation mismatches"
          value={String(summary.validation_mismatches)}
          ok={summary.validation_mismatches === 0}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--muted)]">Lots</h2>
        <div className="overflow-hidden rounded-lg border border-[var(--border)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <Th>Lot</Th>
                <Th>Wafer</Th>
                <Th>Machine</Th>
                <Th>Test time</Th>
                <Th className="text-right">Measurements</Th>
                <Th className="text-right">Fails</Th>
                <Th className="text-right">Fail rate</Th>
              </tr>
            </thead>
            <tbody>
              {lots.map((l) => (
                <tr key={`${l.lot_id}-${l.wafer_id}`} className="border-t border-[var(--border)]">
                  <Td className="font-medium">{l.lot_id}</Td>
                  <Td>{l.wafer_id}</Td>
                  <Td className="text-[var(--muted)]">{l.machine_type}</Td>
                  <Td className="text-[var(--muted)]">
                    {new Date(l.test_time).toLocaleDateString("en-CA")}
                  </Td>
                  <Td className="text-right">{l.measurement_count}</Td>
                  <Td className="text-right">{l.fail_count}</Td>
                  <Td className="text-right">
                    <span className={l.fail_rate > 0.015 ? "text-[#f97316]" : ""}>
                      {(l.fail_rate * 100).toFixed(2)}%
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--muted)]">
          Lowest-Cpk (lot × test item)
        </h2>
        <div className="overflow-hidden rounded-lg border border-[var(--border)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <Th>Lot</Th>
                <Th>Test item</Th>
                <Th className="text-right">Mean</Th>
                <Th className="text-right">σ</Th>
                <Th className="text-right">Cp</Th>
                <Th className="text-right">Cpk</Th>
                <Th className="text-right">Fail rate</Th>
              </tr>
            </thead>
            <tbody>
              {[...lotSummary]
                .filter((r) => r.cpk != null)
                .sort((a, b) => (a.cpk ?? 0) - (b.cpk ?? 0))
                .slice(0, 10)
                .map((r) => (
                  <tr
                    key={`${r.lot_id}-${r.test_item}`}
                    className="border-t border-[var(--border)]"
                  >
                    <Td className="font-medium">{r.lot_id}</Td>
                    <Td>{r.test_item}</Td>
                    <Td className="text-right">{r.mean}</Td>
                    <Td className="text-right">{r.sigma}</Td>
                    <Td className="text-right">{r.cp}</Td>
                    <Td className="text-right">
                      <span className={(r.cpk ?? 1) < 1.0 ? "font-semibold text-[#f97316]" : ""}>
                        {r.cpk}
                      </span>
                    </Td>
                    <Td className="text-right">{(r.fail_rate * 100).toFixed(2)}%</Td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Card({
  label,
  value,
  warn,
  ok,
}: {
  label: string;
  value: string;
  warn?: boolean;
  ok?: boolean;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div
        className={`mt-1 text-2xl font-semibold ${
          warn ? "text-[#f97316]" : ok ? "text-[#4ade80]" : ""
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-2 font-medium ${className}`}>{children}</th>;
}

function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2 ${className}`}>{children}</td>;
}
