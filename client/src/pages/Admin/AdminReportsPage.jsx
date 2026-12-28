import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { downloadReportCsv, getReport } from '../../services/adminAnalyticsService';

const REPORT_TYPES = [
  { value: 'sales', label: 'Sales' },
  { value: 'orders', label: 'Orders' },
  { value: 'products', label: 'Products' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'customers', label: 'Customers' },
  { value: 'payments', label: 'Payments' },
];

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

export function AdminReportsPage() {
  const { showToast } = useStore();
  const [reportType, setReportType] = useState('sales');
  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadReport = useCallback(async () => {
    if (range === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    try {
      const params = {
        range,
        ...(range === 'custom' ? { startDate, endDate } : {}),
      };
      const res = await getReport(reportType, params);
      setReport(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [reportType, range, startDate, endDate, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = {
        range,
        ...(range === 'custom' ? { startDate, endDate } : {}),
      };
      await downloadReportCsv(reportType, params);
      showToast('CSV report downloaded');
    } catch (err) {
      showToast(err.message || 'CSV export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminLayout title="Business Reports & Export">
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              aria-label="Report type"
              className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium"
            >
              {REPORT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label} Report
                </option>
              ))}
            </select>

            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Date range"
              className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium"
            >
              {RANGE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            {range === 'custom' && (
              <>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
                />
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              Print
            </Button>
            <Button size="sm" isLoading={exporting} onClick={handleExportCsv}>
              Export CSV
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        {report?.summary && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Object.entries(report.summary).map(([key, value]) => (
              <div
                key={key}
                className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
              >
                <p className="text-xs capitalize text-[var(--text-muted)]">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="font-mono-num mt-1 text-lg font-bold text-[var(--text-primary)]">
                  {typeof value === 'number' ? value.toLocaleString('en-IN') : String(value)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          {loading ? (
            <div className="p-10">
              <LoadingSpinner label="Generating report..." />
            </div>
          ) : !report?.rows?.length ? (
            <p className="p-10 text-center text-sm text-[var(--text-muted)]">
              No records found for this report and date range.
            </p>
          ) : (
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
                <tr>
                  {report.columns.map((col) => (
                    <th key={col.key} className="px-4 py-3">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {report.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--bg-subtle)]/50">
                    {report.columns.map((col) => (
                      <td key={col.key} className="px-4 py-2.5 font-mono-num">
                        {String(row[col.key] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
