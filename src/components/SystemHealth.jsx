import React, { useState, useEffect } from 'react';
import { getHealth } from '../api';

export default function SystemHealth() {
  const [latency, setLatency] = useState(24);
  const [nodes, setNodes] = useState(9);
  const [load, setLoad] = useState(84);
  const [firewallActive, setFirewallActive] = useState(true);

  useEffect(() => {
    const fetchHealthData = async () => {
      try {
        const data = await getHealth();
        setLatency(data.latency);
        setNodes(data.nodes);
        setLoad(data.load);
        setFirewallActive(data.firewall_active);
      } catch (err) {
        console.error("Error loading health telemetry:", err);
      }
    };

    fetchHealthData();
    // Poll every 3 seconds
    const interval = setInterval(fetchHealthData, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="col-span-12 lg:col-span-4 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
      <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-6">System Health</h4>
      <div className="space-y-6">
        
        {/* Network Latency */}
        <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full animate-pulse ${
              latency < 30 ? 'bg-success' : latency < 45 ? 'bg-warning' : 'bg-danger'
            }`}></div>
            <div>
              <p className="text-label-md text-on-surface dark:text-white">Network Latency</p>
              <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">
                {latency < 30 ? 'Optimal Performance' : latency < 45 ? 'Moderate Load' : 'High Latency'}
              </p>
            </div>
          </div>
          <span className={`font-headline-md text-headline-md transition-colors duration-500 ${
            latency < 30 ? 'text-success' : latency < 45 ? 'text-warning' : 'text-danger'
          }`}>
            {latency}ms
          </span>
        </div>

        {/* Bundler Status */}
        <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-success"></div>
            <div>
              <p className="text-label-md text-on-surface dark:text-white">Bundler Status</p>
              <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">{nodes} nodes online</p>
            </div>
          </div>
          <span className="font-label-sm text-on-surface uppercase tracking-wider bg-success/10 px-2.5 py-1 rounded-lg text-success font-semibold border border-success/15 dark:bg-success/20">
            Healthy
          </span>
        </div>

        {/* Relayer Load */}
        <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              load < 80 ? 'bg-success' : load < 90 ? 'bg-warning' : 'bg-danger'
            }`}></div>
            <div>
              <p className="text-label-md text-on-surface dark:text-white">Relayer Load</p>
              <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">
                {load > 88 ? 'Spike in Mainnet-L2' : 'Stable Processing'}
              </p>
            </div>
          </div>
          <span className={`font-headline-md text-headline-md transition-colors duration-500 ${
            load < 80 ? 'text-success' : load < 90 ? 'text-warning' : 'text-danger'
          }`}>
            {load}%
          </span>
        </div>
        
      </div>
    </div>
  );
}
