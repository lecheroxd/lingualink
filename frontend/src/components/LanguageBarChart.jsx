/**
 * Horizontal grouped bar chart (pure SVG): native speakers vs learners per language.
 */
const COLORS = { native: '#10b981', learning: '#4f46e5' };
const ROW_HEIGHT = 38;
const LABEL_WIDTH = 150;
const CHART_WIDTH = 560;

export default function LanguageBarChart({ data }) {
  const maxValue = Math.max(1, ...data.map((row) => Math.max(row.native, row.learning)));
  const barArea = CHART_WIDTH - LABEL_WIDTH - 40;
  const height = data.length * ROW_HEIGHT + 30;

  return (
    <div>
      <div className="chart-legend">
        <span><i style={{ background: COLORS.native }} /> Native speakers</span>
        <span><i style={{ background: COLORS.learning }} /> Learners</span>
      </div>
      <svg viewBox={`0 0 ${CHART_WIDTH} ${height}`} width="100%" role="img" aria-label="Users per language">
        {data.map((row, index) => {
          const y = index * ROW_HEIGHT + 6;
          return (
            <g key={row.name}>
              <text x={LABEL_WIDTH - 10} y={y + 17} textAnchor="end" fontSize="13" fill="#374151">{row.name}</text>
              {['native', 'learning'].map((type, barIndex) => {
                const width = (row[type] / maxValue) * barArea;
                const barY = y + barIndex * 14;
                return (
                  <g key={type}>
                    <rect x={LABEL_WIDTH} y={barY} width={Math.max(width, 2)} height={12} rx={3} fill={COLORS[type]} />
                    <text x={LABEL_WIDTH + width + 6} y={barY + 10} fontSize="11" fill="#6b7280">{row[type]}</text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
