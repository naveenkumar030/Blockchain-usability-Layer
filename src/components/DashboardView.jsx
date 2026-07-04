import React, { useState, useEffect } from 'react';
import { speedUpLog, cancelLog, createLog } from '../api';

const initialNodes = [
  { id: 1, location: 'New York (US-East)', ip: '192.168.10.1', ping: 24, status: 'Online' },
  { id: 2, location: 'London (UK-South)', ip: '10.0.0.4', ping: 38, status: 'Online' },
  { id: 3, location: 'Tokyo (AP-Northeast)', ip: '192.168.12.84', ping: 82, status: 'Online' },
  { id: 4, location: 'Singapore (AP-West)', ip: '172.16.8.12', ping: 74, status: 'Online' },
  { id: 5, location: 'Sydney (AU-East)', ip: '10.100.2.14', ping: 124, status: 'Online' },
  { id: 6, location: 'São Paulo (SA-East)', ip: '192.168.4.5', ping: 142, status: 'Online' },
  { id: 7, location: 'Paris (EU-West)', ip: '10.200.5.1', ping: 31, status: 'Online' },
  { id: 8, location: 'Frankfurt (EU-Central)', ip: '172.24.9.8', ping: 28, status: 'Online' },
  { id: 9, location: 'Mumbai (AP-South)', ip: '192.168.9.15', ping: 95, status: 'Online' },
];

export default function DashboardView({ logs, setLogs }) {
  const [nodes, setNodes] = useState(initialNodes);
  const [isPingRunning, setIsPingRunning] = useState(false);
  const [gasGwei, setGasGwei] = useState(32);
  const [activeSpeed, setActiveSpeed] = useState('Standard');

  // Filter logs to find active pending transactions
  const pendingTx = logs.filter(log => log.status === 'Pending');

  // Multi-node ping stagger simulation
  const handlePingNodes = () => {
    if (isPingRunning) return;
    setIsPingRunning(true);
    
    setNodes(prev => prev.map(node => ({ ...node, status: 'Pinging', ping: null })));

    nodes.forEach((node, idx) => {
      setTimeout(() => {
        setNodes(prev => prev.map(n => {
          if (n.id === node.id) {
            const simulatedPing = Math.floor(Math.random() * 150) + 15;
            return {
              ...n,
              status: simulatedPing > 120 ? 'Degraded' : 'Online',
              ping: simulatedPing
            };
          }
          return n;
        }));

        if (idx === nodes.length - 1) {
          setIsPingRunning(false);
        }
      }, (idx + 1) * 350); 
    });
  };

  // Speed Up transaction in backend log list
  const handleSpeedUp = async (id) => {
    try {
      await speedUpLog(id);
    } catch (err) {
      console.error("Speed up call failed:", err);
    }
  };

  // Cancel transaction in backend log list
  const handleCancel = async (id) => {
    try {
      await cancelLog(id);
    } catch (err) {
      console.error("Cancel call failed:", err);
    }
  };

  // Gas Policy presets
  const selectGasPreset = (preset) => {
    setActiveSpeed(preset);
    if (preset === 'Low') setGasGwei(12);
    else if (preset === 'Standard') setGasGwei(32);
    else setGasGwei(85);
  };

  // Calculate speed estimation
  const getGasEstimates = (gwei) => {
    const costEth = (gwei * 21000) / 1e9; 
    const costUsd = costEth * 2450.12;
    const blockTime = gwei > 75 ? '12 sec (Next block)' : gwei > 25 ? '1.5 mins' : '8 mins';
    return { costUsd, blockTime };
  };

  const { costUsd, blockTime } = getGasEstimates(gasGwei);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Welcome Header */}
      <div>
        <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Protocol Dashboard</h2>
        <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
          General control overview, RPC network configurations, and operations optimizer.
        </p>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-surface border border-border p-5 rounded-xl dark:bg-inverse-surface dark:border-white/10">
          <span className="text-xs font-semibold text-outline">Network Health</span>
          <p className="text-xl font-bold mt-1 text-success flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse"></span>
            9 Nodes Online
          </p>
        </div>
        <div className="bg-surface border border-border p-5 rounded-xl dark:bg-inverse-surface dark:border-white/10">
          <span className="text-xs font-semibold text-outline">Security Score</span>
          <p className="text-xl font-bold mt-1 text-primary dark:text-inverse-primary">85% Optimal</p>
        </div>
        <div className="bg-surface border border-border p-5 rounded-xl dark:bg-inverse-surface dark:border-white/10">
          <span className="text-xs font-semibold text-outline">Active Gas Limit</span>
          <p className="text-xl font-bold mt-1">30,000,000</p>
        </div>
        <div className="bg-surface border border-border p-5 rounded-xl dark:bg-inverse-surface dark:border-white/10">
          <span className="text-xs font-semibold text-outline">Average Latency</span>
          <p className="text-xl font-bold mt-1 text-deep-teal dark:text-tertiary-fixed-dim">
            {Math.round(nodes.reduce((sum, n) => sum + (n.ping || 0), 0) / nodes.length)}ms
          </p>
        </div>
      </div>

      {/* Node Health Checker */}
      <div className="bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">JSON-RPC Bundler Network</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mt-0.5">
              Verify round-trip latency across geographically distributed scaling nodes.
            </p>
          </div>
          <button
            onClick={handlePingNodes}
            disabled={isPingRunning}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-label-md font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 dark:bg-surface-tint"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isPingRunning ? 'sync' : 'network_ping'}
            </span>
            {isPingRunning ? 'Measuring latency...' : 'Ping RPC Nodes'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {nodes.map(node => (
            <div 
              key={node.id} 
              className="p-4 bg-surface-container-low dark:bg-white/5 rounded-xl border border-border/40 dark:border-white/5 flex justify-between items-center"
            >
              <div>
                <p className="text-xs font-bold text-on-surface dark:text-white">{node.location}</p>
                <code className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/40 font-mono mt-0.5 block">{node.ip}</code>
              </div>

              <div className="text-right shrink-0">
                {node.status === 'Pinging' ? (
                  <span className="w-4 h-4 border-2 border-primary/20 border-t-primary rounded-full animate-spin inline-block dark:border-white/10 dark:border-t-white"></span>
                ) : (
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    node.status === 'Degraded' 
                      ? 'bg-warning/10 text-warning border border-warning/15' 
                      : 'bg-success/10 text-success border border-success/15'
                  }`}>
                    {node.ping ? `${node.ping}ms` : 'Offline'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Operations Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Pending Queue */}
        <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Pending Operation Queue</h4>
          <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
            Review and adjust operations currently locked in the bundler mempool.
          </p>

          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {pendingTx.length > 0 ? (
              pendingTx.map(tx => (
                <div 
                  key={tx.id} 
                  className="p-4 bg-surface-bright dark:bg-white/5 rounded-xl border border-border/50 dark:border-white/5 flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center"
                >
                  <div>
                    <code className="bg-primary/5 text-primary text-[10px] font-mono px-1.5 py-0.5 rounded dark:bg-inverse-primary/10 dark:text-inverse-primary">
                      {tx.method}
                    </code>
                    <p className="text-xs font-bold text-on-surface dark:text-white mt-1.5">{tx.application}</p>
                    <p className="text-[11px] text-outline mt-0.5">{tx.payload}</p>
                  </div>
                  
                  <div className="flex gap-2 w-full sm:w-auto mt-2 sm:mt-0 shrink-0">
                    <button
                      onClick={() => handleSpeedUp(tx.id)}
                      className="flex-1 sm:flex-none px-3 py-1.5 bg-success text-white text-[11px] font-bold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all"
                    >
                      Speed Up
                    </button>
                    <button
                      onClick={() => handleCancel(tx.id)}
                      className="flex-1 sm:flex-none px-3 py-1.5 border border-border text-on-surface-variant text-[11px] font-semibold rounded-lg hover:bg-error/10 hover:text-error hover:border-error/20 transition-all dark:border-white/10 dark:text-inverse-on-surface/60"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 bg-surface-container-low dark:bg-white/5 border border-dashed border-border dark:border-white/10 rounded-xl text-xs text-on-surface-variant dark:text-inverse-on-surface/50">
                No active pending operations in mempool queue.
              </div>
            )}
          </div>
        </div>

        {/* Gas Optimizer */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Relayer Gas Optimizer</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Establish gas price guidelines to sponsor transactions based on priority.
            </p>

            {/* Presets */}
            <div className="grid grid-cols-3 gap-2 bg-surface-container-low dark:bg-white/5 p-1 rounded-xl mb-6">
              {['Low', 'Standard', 'Instant'].map(speed => (
                <button
                  key={speed}
                  onClick={() => selectGasPreset(speed)}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                    activeSpeed === speed
                      ? 'bg-surface text-primary shadow-sm dark:bg-white/10 dark:text-white'
                      : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/55'
                  }`}
                >
                  {speed}
                </button>
              ))}
            </div>

            {/* Range slider */}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-semibold text-outline">Custom Fee (Gwei)</span>
                  <span className="font-bold text-primary dark:text-inverse-primary text-sm">{gasGwei} Gwei</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="120"
                  value={gasGwei}
                  onChange={(e) => {
                    setGasGwei(Number(e.target.value));
                    setActiveSpeed('Custom');
                  }}
                  className="w-full h-1.5 bg-surface-container rounded-lg appearance-none cursor-pointer dark:bg-white/10 accent-primary dark:accent-inverse-primary"
                />
              </div>

              {/* Estimate readouts */}
              <div className="space-y-3.5 pt-4 border-t border-border dark:border-white/10">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-outline">Estimated Processing Speed:</span>
                  <span className="font-bold text-on-surface dark:text-white">{blockTime}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-outline">Cost per basic transaction:</span>
                  <span className="font-bold text-success">${costUsd.toFixed(4)} USD</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-border dark:border-white/10">
            <button 
              onClick={async () => {
                try {
                  await createLog({
                    method: 'eth_sendUserOperation',
                    application: 'Gas Paymaster Tank',
                    payload: `Sponsor Gas Fee Updated: Policy set to ${gasGwei} Gwei`,
                    status: 'Completed'
                  });
                  alert(`Relayer gas policy updated: ${gasGwei} Gwei fee cap active.`);
                } catch (err) {
                  console.error("Error updates gas policy log:", err);
                }
              }}
              className="w-full py-3 bg-primary text-white text-xs font-bold rounded-xl hover:opacity-90 transition-all dark:bg-surface-tint"
            >
              Apply Fee Policy
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
