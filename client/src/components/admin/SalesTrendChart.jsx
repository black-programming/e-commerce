import { useState } from 'react';
import { formatPrice } from '../../utils/formatters';

export function SalesTrendChart({ series = [], metric = 'revenue' }) {
  const [hovered, setHovered] = useState(null);

  if (!series || series.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-[var(--text-muted)]">
        No sales data available for this date range.
      </div>
    );
  }

  const maxValue = Math.max(
    1,
    ...series.map((d) => Number(metric === 'orders' ? d.orders : d.revenue) || 0)
  );
  const visible = series.slice(-60);
  const barWidth = Math.max(4, Math.min(28, 520 / visible.length - 4));
  const chartWidth = Math.max(560, visible.length * (barWidth + 6));
  const chartHeight = 190;
  const padBottom = 26;
  const plotHeight = chartHeight - padBottom - 16;

  return (
    <div className="relative">
      {hovered && (
        <div className="mb-2 flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs">
          <span className="font-mono-num font-medium text-[var(--text-primary)]">
            {hovered.date}
          </span>
          <span className="font-mono-num text-[var(--text-secondary)]">
            Revenue: <strong>{formatPrice(hovered.revenue)}</strong> • Orders:{' '}
            <strong>{hovered.orders}</strong>
            {hovered.refunds > 0 ? ` • Refunds: ${formatPrice(hovered.refunds)}` : ''}
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-52 w-full min-w-[420px]"
          role="img"
          aria-label="Sales trend chart"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = 16 + plotHeight * (1 - t);
            return (
              <line
                key={t}
                x1="0"
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke="var(--border-default)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          {visible.map((point, idx) => {
            const val = Number(metric === 'orders' ? point.orders : point.revenue) || 0;
            const h = val > 0 ? Math.max(4, (val / maxValue) * plotHeight) : 2;
            const x = idx * (barWidth + 6) + 8;
            const y = 16 + plotHeight - h;
            const showLabel =
              visible.length <= 12 || idx % Math.ceil(visible.length / 8) === 0 || idx === visible.length - 1;

            return (
              <g
                key={point.date}
                onMouseEnter={() => setHovered(point)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={h}
                  rx="3"
                  fill={
                    hovered?.date === point.date
                      ? 'var(--color-primary)'
                      : val > 0
                        ? 'var(--color-primary)'
                        : 'var(--border-default)'
                  }
                  opacity={hovered && hovered.date !== point.date ? 0.55 : val > 0 ? 0.9 : 0.45}
                />
                {showLabel && (
                  <text
                    x={x + barWidth / 2}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--text-muted)"
                  >
                    {point.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
