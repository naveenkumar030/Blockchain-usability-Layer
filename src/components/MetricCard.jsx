import React, { useState, useEffect } from 'react';

export default function MetricCard({ 
  icon, 
  title, 
  value, 
  trend, 
  trendDirection, 
  progressColor, 
  progressWidth,
  isCurrency = false
}) {
  const [currentVal, setCurrentVal] = useState(value);
  const [animationClass, setAnimationClass] = useState('');

  // Synchronize internal state with parent backend props
  useEffect(() => {
    if (value !== currentVal) {
      const isIncrease = value > currentVal;
      setAnimationClass(isIncrease ? 'text-success scale-105' : 'text-danger scale-105');
      setCurrentVal(value);

      const timeout = setTimeout(() => setAnimationClass(''), 1000);
      return () => clearTimeout(timeout);
    }
  }, [value]);

  // Format numerical values
  const formatVal = (val) => {
    const formatted = Math.round(val).toLocaleString();
    return isCurrency ? `$${formatted}` : formatted;
  };

  // Color mappings
  const bgColors = {
    'primary': 'bg-primary/10 text-primary dark:bg-inverse-primary/20 dark:text-inverse-primary',
    'deep-teal': 'bg-deep-teal/10 text-deep-teal dark:bg-tertiary-fixed-dim/20 dark:text-tertiary-fixed-dim',
    'premium-gold': 'bg-premium-gold/10 text-premium-gold dark:bg-premium-gold/20 dark:text-premium-gold',
  };

  const progressColors = {
    'primary': 'bg-primary dark:bg-inverse-primary',
    'deep-teal': 'bg-deep-teal dark:bg-tertiary-fixed-dim',
    'premium-gold': 'bg-premium-gold',
  };

  return (
    <div className="bg-surface border border-border p-6 rounded-xl transition-all hover:scale-[1.01] hover:shadow-sm dark:bg-inverse-surface dark:border-white/10">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2 rounded-lg ${bgColors[progressColor] || bgColors['primary']}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        <span className={`flex items-center font-label-md gap-1 ${
          trendDirection === 'up' ? 'text-success' : 'text-danger'
        }`}>
          <span className="material-symbols-outlined text-[16px]">
            {trendDirection === 'up' ? 'trending_up' : 'trending_down'}
          </span>
          {trend}
        </span>
      </div>
      
      <p className="text-label-md text-on-surface-variant dark:text-inverse-on-surface/70">{title}</p>
      
      <h3 className={`font-headline-lg text-headline-lg text-on-surface dark:text-white transition-all duration-300 ${animationClass}`}>
        {formatVal(currentVal)}
      </h3>
      
      <div className="mt-4 h-1 w-full bg-surface-container rounded-full overflow-hidden dark:bg-white/10">
        <div 
          className={`h-full transition-all duration-1000 ${progressColors[progressColor] || progressColors['primary']}`}
          style={{ width: `${progressWidth}%` }}
        ></div>
      </div>
    </div>
  );
}
