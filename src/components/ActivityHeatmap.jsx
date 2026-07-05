import React, { useState, useEffect } from 'react';

const initialHotspots = [
  { id: 'ny', top: '35%', left: '25%', label: 'New York (US-East)', load: 85, active: true },
  { id: 'london', top: '28%', left: '48%', label: 'London (EU-West)', load: 60, active: true },
  { id: 'tokyo', top: '35%', left: '85%', label: 'Tokyo (AP-North)', load: 92, active: true },
  { id: 'singapore', top: '55%', left: '78%', label: 'Singapore (AP-South)', load: 78, active: true },
  { id: 'sydney', top: '80%', left: '88%', label: 'Sydney (OC)', load: 40, active: true },
  { id: 'saopaulo', top: '70%', left: '33%', label: 'São Paulo (SA)', load: 55, active: true },
];

export default function ActivityHeatmap() {
  const [spots, setSpots] = useState(initialHotspots);
  const [stats, setStats] = useState({
    users: 18540,
    sessions: 3109,
    revenue: 2905400
  });
  const [sparklineData, setSparklineData] = useState([20, 35, 25, 45, 60, 50, 75, 65, 80, 95]);

  useEffect(() => {
    // Dynamic real-time data simulator
    const interval = setInterval(() => {
      // Fluctuate hotspot loads
      setSpots(prev => prev.map(spot => ({
        ...spot,
        load: Math.min(100, Math.max(10, spot.load + (Math.random() * 20 - 10)))
      })));

      // Increment stats slightly to simulate live traffic
      setStats(prev => ({
        users: prev.users + Math.floor(Math.random() * 5),
        sessions: prev.sessions + Math.floor(Math.random() * 10 - 3), // slight fluctuation
        revenue: prev.revenue + (Math.random() * 100)
      }));

      // Update sparkline
      setSparklineData(prev => {
        const newData = [...prev.slice(1), Math.floor(Math.random() * 60) + 40];
        return newData;
      });

    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Generate SVG path for sparkline
  const sparklinePath = `M 0,${100 - sparklineData[0]} ` + sparklineData.map((val, idx) => {
    const x = (idx / (sparklineData.length - 1)) * 100;
    const y = 100 - val;
    return `L ${x},${y}`;
  }).join(' ');

  const getStatusColor = (load) => {
    if (load > 85) return 'text-error bg-error';
    if (load > 60) return 'text-warning bg-warning';
    return 'text-success bg-success';
  };

  return (
    <div className="col-span-12 lg:col-span-12 bg-surface border border-border rounded-2xl p-6 dark:bg-inverse-surface dark:border-white/10 mt-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">public</span>
            Global Activity Heatmap
          </h4>
          <p className="text-label-md text-on-surface-variant dark:text-inverse-on-surface/75 mt-1">
            Real-time telemetry and transaction volume distribution.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-surface-container-low dark:bg-white/5 px-4 py-2 rounded-xl border border-border/50 dark:border-white/5">
          <span className="text-xs font-semibold text-on-surface-variant dark:text-inverse-on-surface/50">Load Intensity</span>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-success"></span> <span className="text-[10px] text-outline">Normal</span>
            <span className="w-2.5 h-2.5 rounded-full bg-warning ml-2"></span> <span className="text-[10px] text-outline">High</span>
            <span className="w-2.5 h-2.5 rounded-full bg-error ml-2 animate-pulse"></span> <span className="text-[10px] text-outline">Peak</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-auto lg:h-[450px]">
        
        {/* Dynamic Sidebar Stats */}
        <div className="w-full lg:w-64 shrink-0 flex flex-col gap-4">
          <div className="bg-surface-bright dark:bg-white/5 border border-border/50 dark:border-white/10 rounded-xl p-5 h-full flex flex-col justify-between">
            <div>
              <h5 className="text-xs font-bold text-outline uppercase tracking-wider mb-6">Platform Usage</h5>
              
              <div className="mb-6">
                <span className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/50 font-semibold block mb-1">Total Users</span>
                <div className="text-3xl font-black text-on-surface dark:text-white tracking-tight">
                  {stats.users.toLocaleString()}
                </div>
                
                {/* Live Sparkline */}
                <div className="h-12 mt-4 relative w-full overflow-hidden">
                  <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                    <path 
                      d={sparklinePath} 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="3" 
                      className="text-primary dark:text-inverse-primary drop-shadow-md transition-all duration-500 ease-linear"
                    />
                    <path 
                      d={`${sparklinePath} L 100,100 L 0,100 Z`} 
                      fill="currentColor" 
                      className="text-primary/10 dark:text-inverse-primary/10 transition-all duration-500 ease-linear"
                    />
                  </svg>
                </div>
              </div>

              <div className="mb-6 pb-6 border-b border-border dark:border-white/10">
                <span className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/50 font-semibold block mb-1">Active Sessions</span>
                <div className="text-2xl font-bold text-on-surface dark:text-white flex items-center gap-2">
                  {stats.sessions.toLocaleString()}
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/50 font-semibold block mb-1">Revenue Flow</span>
                <div className="text-xl font-bold text-success">
                  ${(stats.revenue / 1000000).toFixed(3)}M
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Map Area */}
        <div className="flex-1 relative bg-[#f1f5f9] dark:bg-[#0f172a] rounded-xl border border-border/50 dark:border-white/10 overflow-hidden group">
          
          {/* Base Map Image - Clean vector map without baked-in stats */}
          <div className="absolute inset-0 opacity-40 dark:opacity-20 pointer-events-none" 
               style={{
                 backgroundImage: 'url("https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg")',
                 backgroundSize: '100% 100%',
                 backgroundPosition: 'center',
                 backgroundRepeat: 'no-repeat',
                 filter: 'grayscale(100%)'
               }}
          />

          {/* Map Grid overlay for tech look */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none opacity-50"></div>

          {/* Sweeping Radar Effect */}
          <div className="absolute top-1/2 left-1/2 w-[200%] h-[200%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/20 bg-[conic-gradient(from_0deg,transparent_0deg,rgba(var(--color-primary),0.1)_360deg)] animate-[spin_8s_linear_infinite] pointer-events-none dark:border-white/5"></div>

          {/* Dynamic Nodes */}
          {spots.map((spot) => {
            const colorClass = getStatusColor(spot.load);
            const loadStr = spot.load.toFixed(0);
            
            return (
              <div 
                key={spot.id} 
                className="absolute transform -translate-x-1/2 -translate-y-1/2 z-10"
                style={{ top: spot.top, left: spot.left }}
              >
                {/* Ping Animation */}
                <div className="relative flex justify-center items-center group/node cursor-crosshair">
                  
                  {/* Outer glow based on load */}
                  <div 
                    className={`absolute rounded-full ${colorClass.split(' ')[1]} opacity-20 animate-ping`}
                    style={{ 
                      width: `${spot.load}px`, 
                      height: `${spot.load}px`,
                      animationDuration: spot.load > 80 ? '1s' : '2.5s'
                    }}
                  ></div>
                  
                  {/* Center Dot */}
                  <div className={`w-3 h-3 rounded-full ${colorClass.split(' ')[1]} ring-4 ring-white dark:ring-black relative z-10 shadow-lg`}></div>
                  
                  {/* Tooltip Overlay */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 bg-surface border border-border shadow-2xl rounded-lg p-3 w-40 opacity-0 group-hover/node:opacity-100 transition-all duration-300 pointer-events-none dark:bg-inverse-surface dark:border-white/10 z-50">
                    <p className="text-[10px] font-bold text-outline uppercase tracking-wider mb-1">{spot.label}</p>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-on-surface dark:text-white font-semibold">Network Load</span>
                      <span className={`text-xs font-black ${colorClass.split(' ')[0]}`}>{loadStr}%</span>
                    </div>
                    {/* Tiny progress bar */}
                    <div className="w-full bg-surface-container-highest dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                      <div className={`h-full ${colorClass.split(' ')[1]} transition-all duration-500`} style={{ width: `${loadStr}%` }}></div>
                    </div>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
