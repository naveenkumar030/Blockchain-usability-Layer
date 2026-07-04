import React, { useState } from 'react';

const chartData = {
  daily: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    values: [12000, 14500, 11800, 16200, 15000, 19500, 22400],
    percentage: [30, 45, 33, 58, 52, 78, 90]
  },
  monthly: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
    values: [280000, 340000, 310000, 420000, 390000, 510000, 480000, 580000, 640000, 720000],
    percentage: [25, 33, 29, 48, 42, 60, 55, 70, 78, 90]
  }
};

export default function AcquisitionChart() {
  const [view, setView] = useState('daily');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const data = chartData[view];
  const width = 800;
  const height = 320;
  const padding = 40;

  // Calculate coordinates based on data percentages
  const points = data.percentage.map((pct, idx) => {
    const x = padding + (idx * (width - 2 * padding)) / (data.percentage.length - 1);
    // Remember: SVG y-axis starts at 0 at the top, so we subtract from height
    const y = height - padding - (pct / 100) * (height - 2 * padding);
    return { x, y, value: data.values[idx], label: data.labels[idx] };
  });

  // Create standard SVG path strings
  const createPaths = () => {
    if (points.length === 0) return { stroke: '', fill: '' };
    
    // Generate Catmull-Rom or simple cubic bezier curve strings
    let pathStroke = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) / 2;
      const cpY1 = p0.y;
      const cpX2 = p0.x + (p1.x - p0.x) / 2;
      const cpY2 = p1.y;
      pathStroke += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }

    const pathFill = `${pathStroke} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;
    return { stroke: pathStroke, fill: pathFill };
  };

  const { stroke, fill } = createPaths();

  return (
    <div className="col-span-12 lg:col-span-8 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">User Acquisition Trends</h4>
          <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">Tracking protocol signups and wallet indexing</p>
        </div>
        <div className="flex gap-2 bg-surface-container-low p-1 rounded-lg dark:bg-white/5">
          <button
            onClick={() => setView('daily')}
            className={`px-4 py-1.5 rounded-md text-label-sm transition-all ${
              view === 'daily'
                ? 'bg-primary text-white dark:bg-surface-tint'
                : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white'
            }`}
          >
            Daily
          </button>
          <button
            onClick={() => setView('monthly')}
            className={`px-4 py-1.5 rounded-md text-label-sm transition-all ${
              view === 'monthly'
                ? 'bg-primary text-white dark:bg-surface-tint'
                : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white'
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="h-[320px] relative w-full overflow-hidden rounded-lg border border-outline-variant/30 dark:border-white/5 flex items-end">
        <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#3525cd" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3525cd" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="currentColor" className="text-border dark:text-white/5" strokeDasharray="4 4" />
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="currentColor" className="text-border dark:text-white/5" strokeDasharray="4 4" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="currentColor" className="text-border dark:text-white/5" />

          {/* Area Path */}
          {fill && <path d={fill} fill="url(#chartGradient)" className="transition-all duration-500" />}
          
          {/* Stroke Path */}
          {stroke && <path d={stroke} fill="none" stroke="#3525cd" strokeWidth="3" className="transition-all duration-500 dark:stroke-inverse-primary" />}

          {/* Interaction Nodes */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="5"
                fill="white"
                stroke="#3525cd"
                strokeWidth="2.5"
                className="cursor-pointer hover:r-7 transition-all dark:stroke-inverse-primary dark:fill-inverse-surface"
                onMouseEnter={() => setHoveredPoint(pt)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
            </g>
          ))}
        </svg>

        {/* X-Axis labels */}
        <div className="absolute bottom-1.5 left-0 right-0 px-10 flex justify-between text-[11px] font-medium text-outline dark:text-inverse-on-surface/40 pointer-events-none">
          {data.labels.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>

        {/* Hover Tooltip */}
        {hoveredPoint && (
          <div 
            className="absolute bg-on-surface text-white text-xs px-3 py-2 rounded-lg shadow-xl pointer-events-none transition-all duration-100 z-10 border border-white/10 dark:bg-surface dark:text-on-surface"
            style={{ 
              left: `${(hoveredPoint.x / width) * 100}%`, 
              top: `${(hoveredPoint.y / height) * 100 - 15}%`,
              transform: 'translate(-50%, -100%)'
            }}
          >
            <p className="font-semibold">{hoveredPoint.label}</p>
            <p className="opacity-80">{hoveredPoint.value.toLocaleString()} Users</p>
          </div>
        )}
      </div>
    </div>
  );
}
