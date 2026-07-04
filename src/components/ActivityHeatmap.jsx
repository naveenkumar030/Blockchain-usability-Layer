import React, { useState, useEffect } from 'react';

const hotspotsList = [
  { id: 'ny', col: 'col-start-3', row: 'row-start-2', baseSize: 'w-12 h-12', label: 'New York', activity: 'High' },
  { id: 'london', col: 'col-start-6', row: 'row-start-2', baseSize: 'w-8 h-8', label: 'London', activity: 'Medium' },
  { id: 'tokyo', col: 'col-start-11', row: 'row-start-2', baseSize: 'w-16 h-16', label: 'Tokyo', activity: 'Peak' },
  { id: 'singapore', col: 'col-start-10', row: 'row-start-3', baseSize: 'w-10 h-10', label: 'Singapore', activity: 'High' },
  { id: 'sydney', col: 'col-start-12', row: 'row-start-5', baseSize: 'w-6 h-6', label: 'Sydney', activity: 'Low' },
  { id: 'saopaulo', col: 'col-start-4', row: 'row-start-4', baseSize: 'w-8 h-8', label: 'São Paulo', activity: 'Medium' },
];

export default function ActivityHeatmap() {
  const [pulseSpots, setPulseSpots] = useState(hotspotsList);
  const [activeTriggers, setActiveTriggers] = useState([]);

  useEffect(() => {
    // Periodically trigger a random hotspot spike
    const interval = setInterval(() => {
      const randomSpot = hotspotsList[Math.floor(Math.random() * hotspotsList.length)];
      
      const newTrigger = {
        id: Math.random().toString(),
        col: randomSpot.col,
        row: randomSpot.row,
        size: Math.random() > 0.5 ? 'w-20 h-20' : 'w-14 h-14'
      };

      setActiveTriggers(prev => [...prev, newTrigger]);

      // Remove after animation completes
      setTimeout(() => {
        setActiveTriggers(prev => prev.filter(t => t.id !== newTrigger.id));
      }, 2000);

    }, 3500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="col-span-12 lg:col-span-12 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 mt-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">Global Activity Heatmap</h4>
          <p className="text-label-md text-on-surface-variant dark:text-inverse-on-surface/75">
            Real-time distribution of transaction volume by geographic region.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">Low Activity</span>
          <div className="flex gap-1">
            <div className="w-4 h-4 bg-primary/10 rounded dark:bg-inverse-primary/10"></div>
            <div className="w-4 h-4 bg-primary/35 rounded dark:bg-inverse-primary/30"></div>
            <div className="w-4 h-4 bg-primary/65 rounded dark:bg-inverse-primary/60"></div>
            <div className="w-4 h-4 bg-primary rounded dark:bg-inverse-primary"></div>
          </div>
          <span className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">Peak Load</span>
        </div>
      </div>

      <div className="relative w-full h-[400px] bg-slate-50 dark:bg-black/10 rounded-xl overflow-hidden border border-border/50 dark:border-white/5">
        <img 
          className="w-full h-full object-cover opacity-60 dark:opacity-40" 
          alt="World Map Dashboard overlay"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCfG2o_asBffDXXgM-5xsOXiay2_jjUFBKPntWJwoZJs1azJ1mKr1z3LFIppC9fQzOuk7l_1gfuC47gTJR7EPTTcKW4wMS5oYXWRCxoHZrxPZShPyDVmmbD04CXaRjydkBP1Op8npqKOTed4t0PsbugAA0CJSGKvWShhF9D1n7dAAxyD6Hd7on2lCDIZj316G0G1ZC0LdTTJEAtIshjHSgJuT4scWCHHqXdKCnNVhH6pAqahWeWkyOWWg"
        />

        {/* Static + Dynamic Overlay Heatmap Effect (SVG Dots) */}
        <div className="absolute inset-0 grid grid-cols-12 grid-rows-6 pointer-events-none p-4">
          
          {/* Base pulsing spots */}
          {pulseSpots.map((spot) => (
            <div 
              key={spot.id} 
              className={`${spot.col} ${spot.row} ${spot.baseSize} bg-primary/30 rounded-full blur-xl animate-pulse dark:bg-inverse-primary/30`}
              style={{ animationDuration: spot.id === 'tokyo' ? '2s' : '3.5s' }}
            ></div>
          ))}

          {/* Dynamic flashing nodes from live events */}
          {activeTriggers.map((trig) => (
            <div 
              key={trig.id} 
              className={`${trig.col} ${trig.row} ${trig.size} bg-secondary/60 rounded-full blur-2xl animate-ping dark:bg-inverse-primary/60`}
            ></div>
          ))}

        </div>
      </div>
    </div>
  );
}
