import React, { useState, useEffect, useRef, useMemo } from 'react';

export default function AcquisitionChart({ totalUsers }) {
  const [view, setView] = useState('daily');
  const [hoverIdx, setHoverIdx] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // Real initial data
  const [dataState, setDataState] = useState({
    daily: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      values: [12000, 14500, 11800, 16200, 15000, 19500, 22400]
    },
    monthly: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
      values: [280000, 340000, 310000, 420000, 390000, 510000, 480000, 580000, 640000, 720000]
    }
  });

  const prevUsersRef = useRef(totalUsers);

  // Update latest point on real-time telemetry (simulating live signups)
  useEffect(() => {
    if (!totalUsers) return;
    if (prevUsersRef.current === null || prevUsersRef.current === undefined) {
      prevUsersRef.current = totalUsers;
      return;
    }
    
    const diff = totalUsers - prevUsersRef.current;
    if (diff > 0) {
      setDataState(prev => {
        const nextDaily = [...prev.daily.values];
        const nextMonthly = [...prev.monthly.values];
        
        // Add live traffic to the latest point
        nextDaily[nextDaily.length - 1] += diff;
        nextMonthly[nextMonthly.length - 1] += diff;

        return {
          daily: { ...prev.daily, values: nextDaily },
          monthly: { ...prev.monthly, values: nextMonthly }
        };
      });
      prevUsersRef.current = totalUsers;
    }
  }, [totalUsers]);

  const data = dataState[view];
  const width = 800;
  const height = 320;
  const padding = { top: 30, right: 40, bottom: 40, left: 40 };

  // Calculate scales
  const minVal = Math.min(...data.values) * 0.85; // Give 15% bottom padding
  const maxVal = Math.max(...data.values) * 1.05; // Give 5% top padding

  const points = useMemo(() => {
    return data.values.map((val, idx) => {
      const x = padding.left + (idx * (width - padding.left - padding.right)) / (data.values.length - 1);
      const y = height - padding.bottom - ((val - minVal) / (maxVal - minVal)) * (height - padding.top - padding.bottom);
      return { x, y, value: val, label: data.labels[idx], idx };
    });
  }, [data, minVal, maxVal, width, height]);

  // Spline curve generation
  const createPaths = () => {
    if (points.length === 0) return { stroke: '', fill: '' };
    
    let pathStroke = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) / 2;
      const cpX2 = p0.x + (p1.x - p0.x) / 2;
      pathStroke += ` C ${cpX1} ${p0.y}, ${cpX2} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const pathFill = `${pathStroke} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`;
    return { stroke: pathStroke, fill: pathFill };
  };

  const { stroke, fill } = createPaths();

  // Draw animation state
  const pathRef = useRef(null);
  const [dashOffset, setDashOffset] = useState(2500);

  useEffect(() => {
    setIsAnimating(true);
    setDashOffset(2500);
    // Trigger the line draw animation
    const timeout = setTimeout(() => {
      setDashOffset(0);
      setIsAnimating(false);
    }, 50);
    return () => clearTimeout(timeout);
  }, [view]);

  // Mouse interaction for crosshair
  const handleMouseMove = (e) => {
    if (isAnimating) return;
    const svgRect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - svgRect.left;
    
    // Convert mouseX to SVG viewBox coordinates
    const viewBoxX = (mouseX / svgRect.width) * width;
    
    // Find closest point on X axis
    let closest = points[0];
    let minDist = Math.abs(points[0].x - viewBoxX);
    
    for (let i = 1; i < points.length; i++) {
      const dist = Math.abs(points[i].x - viewBoxX);
      if (dist < minDist) {
        minDist = dist;
        closest = points[i];
      }
    }
    setHoverIdx(closest.idx);
  };

  const handleMouseLeave = () => {
    setHoverIdx(null);
  };

  const hoveredPoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="col-span-12 lg:col-span-8 bg-surface border border-border rounded-2xl p-gutter dark:bg-inverse-surface dark:border-white/10 shadow-sm transition-all">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">trending_up</span>
            User Acquisition Trends
          </h4>
          <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mt-1">
            Tracking protocol signups and real-time wallet indexing
          </p>
        </div>
        <div className="flex gap-2 bg-surface-container-low p-1 rounded-xl border border-border/50 dark:border-white/5 dark:bg-black/20">
          <button
            onClick={() => setView('daily')}
            className={`px-5 py-1.5 rounded-lg text-label-sm font-semibold transition-all duration-300 ${
              view === 'daily'
                ? 'bg-primary text-white shadow-md dark:bg-surface-tint'
                : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white'
            }`}
          >
            Daily
          </button>
          <button
            onClick={() => setView('monthly')}
            className={`px-5 py-1.5 rounded-lg text-label-sm font-semibold transition-all duration-300 ${
              view === 'monthly'
                ? 'bg-primary text-white shadow-md dark:bg-surface-tint'
                : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white'
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="h-[340px] relative w-full overflow-hidden rounded-xl border border-outline-variant/30 dark:border-white/5 bg-slate-50/50 dark:bg-[#0b1320] flex items-end">
        
        {/* SVG Chart Layer */}
        <svg 
          className="w-full h-full cursor-crosshair" 
          viewBox={`0 0 ${width} ${height}`} 
          preserveAspectRatio="none"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <defs>
            <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--color-primary, #3525cd)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="var(--color-primary, #3525cd)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="gridGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
              <stop offset="50%" stopColor="currentColor" stopOpacity="0.1" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid lines - horizontal */}
          {[1, 2, 3].map((line, i) => (
            <line 
              key={i}
              x1={padding.left} 
              y1={padding.top + (i * (height - padding.top - padding.bottom) / 3)} 
              x2={width - padding.right} 
              y2={padding.top + (i * (height - padding.top - padding.bottom) / 3)} 
              stroke="currentColor" 
              className="text-border dark:text-white/5" 
              strokeDasharray="4 4" 
            />
          ))}
          {/* Base X Axis */}
          <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="currentColor" className="text-border dark:text-white/10" />

          {/* Area Fill - Rendered instantly but faded in */}
          {fill && (
            <path 
              d={fill} 
              fill="url(#chartGradient)" 
              className="transition-opacity duration-1000 ease-out" 
              style={{ opacity: isAnimating ? 0 : 1 }}
            />
          )}
          
          {/* Animated Stroke Path */}
          {stroke && (
            <path 
              ref={pathRef}
              d={stroke} 
              fill="none" 
              stroke="var(--color-primary, #3525cd)" 
              strokeWidth="4" 
              strokeLinecap="round"
              className="dark:stroke-inverse-primary"
              style={{
                strokeDasharray: 2500,
                strokeDashoffset: dashOffset,
                transition: 'stroke-dashoffset 1.2s cubic-bezier(0.25, 1, 0.5, 1)'
              }}
            />
          )}

          {/* Crosshair (Vertical Line) */}
          {hoveredPoint && (
            <line
              x1={hoveredPoint.x}
              y1={padding.top}
              x2={hoveredPoint.x}
              y2={height - padding.bottom}
              stroke="var(--color-primary, #3525cd)"
              strokeWidth="1"
              strokeDasharray="4 4"
              className="opacity-50 dark:stroke-inverse-primary transition-all duration-75"
            />
          )}

          {/* Data Points */}
          {points.map((pt, idx) => {
            const isHovered = hoverIdx === idx;
            const isLast = idx === points.length - 1;
            
            return (
              <g key={idx} style={{ opacity: isAnimating ? 0 : 1, transition: 'opacity 1.5s ease-out' }}>
                {/* Ping effect on the latest point to show it's "live" */}
                {isLast && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="12"
                    fill="var(--color-primary, #3525cd)"
                    className="opacity-20 animate-ping dark:fill-inverse-primary"
                  />
                )}
                
                {/* The actual dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? "7" : "5"}
                  fill="white"
                  stroke="var(--color-primary, #3525cd)"
                  strokeWidth={isHovered ? "3" : "2.5"}
                  className="transition-all duration-200 ease-out dark:stroke-inverse-primary dark:fill-inverse-surface"
                />
              </g>
            );
          })}
        </svg>

        {/* X-Axis labels */}
        <div className="absolute bottom-2 left-0 right-0 flex justify-between text-[11px] font-bold text-on-surface-variant dark:text-inverse-on-surface/50 pointer-events-none" style={{ paddingLeft: padding.left, paddingRight: padding.right }}>
          {data.labels.map((label, i) => (
            <span key={i} className="w-10 text-center -ml-5">{label}</span>
          ))}
        </div>

        {/* Floating Tooltip */}
        {hoveredPoint && (
          <div 
            className="absolute pointer-events-none z-20 transition-all duration-75 ease-out"
            style={{ 
              left: `${(hoveredPoint.x / width) * 100}%`, 
              top: `${(hoveredPoint.y / height) * 100}%`,
              transform: 'translate(-50%, calc(-100% - 15px))'
            }}
          >
            <div className="bg-surface/90 backdrop-blur-md border border-border shadow-2xl rounded-xl p-3 min-w-[120px] dark:bg-inverse-surface/90 dark:border-white/10 relative">
              {/* Tooltip caret */}
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-surface border-b border-r border-border rotate-45 dark:bg-[#1f2937] dark:border-white/10"></div>
              
              <div className="relative z-10 text-center">
                <span className="text-[10px] font-bold text-outline uppercase tracking-wider block mb-1">
                  {hoveredPoint.label}
                </span>
                <span className="text-lg font-black text-primary dark:text-inverse-primary block">
                  {hoveredPoint.value.toLocaleString()}
                </span>
                <span className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/60 font-semibold">
                  New Signups
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
