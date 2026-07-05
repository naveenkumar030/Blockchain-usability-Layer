import React, { useState, useEffect } from 'react';

export default function TransactionCenter({ ledger, searchQuery }) {
  const [localLedger, setLocalLedger] = useState(ledger);
  const [typeFilter, setTypeFilter] = useState('All');
  const [inspectingTx, setInspectingTx] = useState(null);
  
  // Dynamic Streaming States
  const [isStreaming, setIsStreaming] = useState(true);
  const [newTxIds, setNewTxIds] = useState(new Set());
  const [tps, setTps] = useState(2.4);
  const [mempoolCount, setMempoolCount] = useState(3);

  // Sync with prop updates from backend metrics loop
  useEffect(() => {
    setLocalLedger(prev => {
      const prevIds = new Set(prev.map(tx => tx.id));
      const newItems = ledger.filter(tx => !prevIds.has(tx.id));
      if (newItems.length > 0) {
        const idsToHighlight = newItems.map(item => item.id);
        setNewTxIds(old => {
          const next = new Set(old);
          idsToHighlight.forEach(id => next.add(id));
          return next;
        });
        setTimeout(() => {
          setNewTxIds(old => {
            const next = new Set(old);
            idsToHighlight.forEach(id => next.delete(id));
            return next;
          });
        }, 2000);
        return [...newItems, ...prev];
      }
      return prev.length === 0 ? ledger : prev;
    });
  }, [ledger]);

  // Local simulated live transaction streamer
  useEffect(() => {
    if (!isStreaming) return;

    const interval = setInterval(() => {
      const presets = [
        { type: 'Transfer', asset: 'ETH', amount: parseFloat((Math.random() * 4 + 0.1).toFixed(3)), from: 'Main Treasury Vault', to: 'Operational Hotwallet' },
        { type: 'Transfer', asset: 'USDC', amount: Math.floor(Math.random() * 8000 + 100), from: 'Main Treasury Vault', to: '0x' + Array.from({length: 8}, () => Math.floor(Math.random()*16).toString(16)).join('') + '...' },
        { type: 'Contract Deploy', asset: Math.random() > 0.5 ? 'NexusFactory' : 'DynamicPaymaster', amount: 0, from: 'Nexus Wallet SDK', to: '0x' + Array.from({length: 8}, () => Math.floor(Math.random()*16).toString(16)).join('') + '...' },
        { type: 'Gas Sponsor', asset: 'ETH', amount: 0.042, from: Math.random() > 0.5 ? 'FintechX App' : 'Yield Protocol Admin', to: 'Bundler Network' }
      ];
      
      const chosen = presets[Math.floor(Math.random() * presets.length)];
      const randomHash = '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const newTxId = Math.random().toString();

      const newTx = {
        id: newTxId,
        hash: randomHash,
        type: chosen.type,
        asset: chosen.asset,
        amount: chosen.amount,
        from: chosen.from,
        to: chosen.to,
        status: Math.random() > 0.15 ? 'Completed' : (Math.random() > 0.5 ? 'Pending' : 'Failed'),
        gas: parseFloat((Math.random() * 0.01 + 0.001).toFixed(4)),
        time: 'Just now'
      };

      setLocalLedger(prev => [newTx, ...prev]);
      
      // Flash row
      setNewTxIds(old => {
        const next = new Set(old);
        next.add(newTxId);
        return next;
      });
      setTimeout(() => {
        setNewTxIds(old => {
          const next = new Set(old);
          next.delete(newTxId);
          return next;
        });
      }, 2000);

      // Fluctuate dashboard stats
      setTps(parseFloat((1.2 + Math.random() * 3.1).toFixed(1)));
      setMempoolCount(Math.floor(Math.random() * 5) + 1);

    }, 4000);

    return () => clearInterval(interval);
  }, [isStreaming]);

  // Filters types
  const filters = ['All', 'Transfers', 'Contracts', 'Gas Sponsor'];

  // Handle Export CSV
  const handleExportCSV = () => {
    const headers = ['Tx Hash', 'Type', 'Asset', 'Amount', 'From', 'To', 'Status', 'Gas Paid', 'Time'];
    const rows = localLedger.map(tx => [
      tx.hash,
      tx.type,
      tx.asset,
      tx.amount,
      tx.from,
      tx.to,
      tx.status,
      tx.gas,
      tx.time
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `nexus_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter logs
  const filteredLedger = localLedger.filter(tx => {
    const matchesSearch = 
      tx.hash.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.to.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.asset.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = 
      typeFilter === 'All' || 
      (typeFilter === 'Transfers' && tx.type === 'Transfer') ||
      (typeFilter === 'Contracts' && tx.type === 'Contract Deploy') ||
      (typeFilter === 'Gas Sponsor' && tx.type === 'Gas Sponsor');

    return matchesSearch && matchesType;
  });

  const getStatusBadge = (status) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-success/10 text-success border-success/20 dark:bg-success/20';
      case 'pending':
        return 'bg-warning/10 text-warning border-warning/20 animate-pulse dark:bg-warning/20';
      case 'failed':
      default:
        return 'bg-error/10 text-error border-error/20 dark:bg-error/20';
    }
  };

  return (
    <div className="relative animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Transaction Center</h2>
          <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
            Enterprise transaction ledger for safe multi-sig assets and contract state changes.
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-surface border border-border rounded-xl text-label-md text-on-surface-variant hover:bg-surface-container-low transition-all dark:bg-white/5 dark:border-white/10 dark:text-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">download</span>
            Export Ledger CSV
          </button>
        </div>
      </div>

      {/* Dynamic Telemetry Panel */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[10px] font-bold text-outline uppercase tracking-wider">Ingestion Feed</p>
            <h5 className="text-xs font-bold text-on-surface dark:text-white mt-1 flex items-center gap-2">
              {isStreaming ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                  </span>
                  <span className="text-success font-semibold">Active Streaming</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-outline"></span>
                  <span className="text-outline font-semibold">Paused</span>
                </>
              )}
            </h5>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-outline font-semibold">Live Mode</span>
            <button
              onClick={() => setIsStreaming(!isStreaming)}
              className={`w-11 h-6 rounded-full transition-all relative cursor-pointer border-none ${
                isStreaming ? 'bg-primary' : 'bg-outline/35'
              }`}
            >
              <div 
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                  isStreaming ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-outline uppercase tracking-wider">Transaction Velocity</span>
          <h5 className="text-sm font-bold text-on-surface dark:text-white mt-1.5 font-mono">
            {isStreaming ? `${tps} Tx/s` : '0.0 Tx/s'}
          </h5>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-outline uppercase tracking-wider">Mempool Queue Size</span>
          <h5 className="text-sm font-bold text-on-surface dark:text-white mt-1.5 font-mono">
            {isStreaming ? `${mempoolCount} Pending` : '0 Pending'}
          </h5>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-outline uppercase tracking-wider">Index Sync Status</span>
          <h5 className="text-sm font-bold text-success mt-1.5 flex items-center gap-1">
            <span className="material-symbols-outlined text-[18px]">cloud_done</span> Synced (L2 Indexer)
          </h5>
        </div>
      </div>

      {/* Filter and Ledger Table Card */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden dark:bg-inverse-surface dark:border-white/10">
        
        <div className="p-gutter border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface-bright dark:bg-white/5 dark:border-white/10">
          <span className="font-semibold text-label-md text-on-surface dark:text-white">Treasury Operation History</span>
          
          <div className="flex gap-1.5 bg-surface-container/60 p-1 rounded-lg dark:bg-black/20">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setTypeFilter(f)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer border-none ${
                  typeFilter === f
                    ? 'bg-surface text-primary shadow-sm dark:bg-white/10 dark:text-white'
                    : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/55'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low dark:bg-white/5 border-b border-border dark:border-white/10">
              <tr>
                <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Transaction Hash</th>
                <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Type</th>
                <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Value / Asset</th>
                <th className="px-gutter py-4 text-label-sm text-outline tracking-wider dark:text-inverse-on-surface/50 uppercase">From</th>
                <th className="px-gutter py-4 text-label-sm text-outline tracking-wider dark:text-inverse-on-surface/50 uppercase">To</th>
                <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Status</th>
                <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border dark:divide-white/10">
              {filteredLedger && filteredLedger.length > 0 ? (
                filteredLedger.map((tx) => (
                  <tr 
                    key={tx.id}
                    onClick={() => setInspectingTx(tx)}
                    className={`hover:bg-surface-container-lowest dark:hover:bg-white/5 cursor-pointer transition-all duration-700 ${
                      newTxIds.has(tx.id) ? 'bg-success/15 dark:bg-success/20 animate-pulse' : ''
                    }`}
                  >
                    <td className="px-gutter py-4 font-mono text-xs text-primary dark:text-inverse-primary font-semibold hover:underline">
                      {tx.hash.slice(0, 16)}...{tx.hash.slice(-14)}
                    </td>
                    <td className="px-gutter py-4 text-label-sm font-semibold text-on-surface dark:text-white">
                      {tx.type}
                    </td>
                    <td className="px-gutter py-4 text-label-md font-semibold text-on-surface dark:text-white">
                      {tx.type === 'Contract Deploy' ? (
                        <span className="text-outline font-mono text-[11px] bg-surface-container/50 px-2 py-0.5 rounded border border-border/40 dark:bg-white/5 dark:border-white/5">{tx.asset}</span>
                      ) : (
                        `${tx.amount.toLocaleString()} ${tx.asset}`
                      )}
                    </td>
                    <td className="px-gutter py-4 text-label-sm text-on-surface-variant dark:text-inverse-on-surface/75 truncate max-w-[120px]" title={tx.from}>
                      {tx.from}
                    </td>
                    <td className="px-gutter py-4 text-label-sm text-on-surface-variant dark:text-inverse-on-surface/75 truncate max-w-[120px]" title={tx.to}>
                      {tx.to}
                    </td>
                    <td className="px-gutter py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border rounded-lg text-xs font-semibold ${getStatusBadge(tx.status)}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          tx.status === 'Completed' ? 'bg-success' : tx.status === 'Pending' ? 'bg-warning' : 'bg-danger'
                        }`}></span>
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-gutter py-4 text-label-sm text-on-surface-variant dark:text-inverse-on-surface/40">
                      {tx.time}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-gutter py-8 text-center text-on-surface-variant dark:text-inverse-on-surface/50">
                    No matching operations found in ledger index.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspecting Transaction Slide-Over Drawer */}
      {inspectingTx && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div 
            onClick={() => setInspectingTx(null)}
            className="absolute inset-0 bg-on-surface/30 backdrop-blur-xs transition-opacity"
          />

          <div className="relative w-full max-w-lg h-full bg-surface border-l border-border dark:bg-inverse-surface dark:border-white/10 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between animate-in slide-in-from-right duration-300">
            <div>
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-border dark:border-white/10">
                <h3 className="font-headline-md text-headline-md text-on-surface dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary dark:text-inverse-primary">receipt</span>
                  Transaction Details
                </h3>
                <button 
                  onClick={() => setInspectingTx(null)}
                  className="text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white border-none bg-transparent cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="space-y-5 text-xs text-on-surface dark:text-white">
                
                <div className="bg-surface-bright dark:bg-white/5 border border-border/50 dark:border-white/5 p-4 rounded-xl">
                  <span className="block text-outline font-semibold mb-1">Transaction Hash</span>
                  <code className="block select-all font-mono text-[11px] break-all text-primary dark:text-inverse-primary leading-tight">
                    {inspectingTx.hash}
                  </code>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-surface-bright dark:bg-white/5 border border-border/50 dark:border-white/5 p-4 rounded-xl">
                    <span className="block text-outline font-semibold mb-1">Method Type</span>
                    <span className="font-bold text-sm">{inspectingTx.type}</span>
                  </div>
                  <div className="bg-surface-bright dark:bg-white/5 border border-border/50 dark:border-white/5 p-4 rounded-xl">
                    <span className="block text-outline font-semibold mb-1">Settled Status</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border ${getStatusBadge(inspectingTx.status)}`}>
                      {inspectingTx.status}
                    </span>
                  </div>
                </div>

                <div className="bg-surface-bright dark:bg-white/5 border border-border/50 dark:border-white/5 p-4 rounded-xl space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-border/30 dark:border-white/5">
                    <span className="text-outline font-semibold">From Account</span>
                    <span className="font-semibold">{inspectingTx.from}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-outline font-semibold">To Address</span>
                    <span className="font-semibold truncate max-w-[200px]" title={inspectingTx.to}>{inspectingTx.to}</span>
                  </div>
                </div>

                <div className="bg-surface-bright dark:bg-white/5 border border-border/50 dark:border-white/5 p-4 rounded-xl space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-border/30 dark:border-white/5">
                    <span className="text-outline font-semibold">Gas Paid</span>
                    <span className="font-mono">{inspectingTx.gas} ETH</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-outline font-semibold">Confirmations Block</span>
                    <span className="font-semibold">{inspectingTx.status === 'Completed' ? '128 Blocks (Finalized)' : inspectingTx.status === 'Pending' ? '0 Blocks' : 'Failed'}</span>
                  </div>
                </div>

                {inspectingTx.error && (
                  <div className="bg-error/10 border border-error/20 p-4 rounded-xl">
                    <span className="block text-error font-bold mb-1">Execution Revert Reason</span>
                    <p className="font-semibold text-error text-[11px]">{inspectingTx.error}</p>
                  </div>
                )}

                <div>
                  <span className="block text-outline font-semibold mb-1.5">Consensus Signatures (Ed25519)</span>
                  <pre className="p-3 bg-black/5 dark:bg-black/45 rounded-lg font-mono text-[10px] text-on-surface dark:text-inverse-primary leading-tight select-all">
                    {JSON.stringify({
                      multisigPolicy: "2-of-3",
                      signatures: [
                        { admin: "VaultAdmin_1", r: "0x8f5a...", s: "0x2bc1...", v: 27 },
                        { admin: "VaultAdmin_2", r: "0x42f0...", s: "0xbb19...", v: 28 }
                      ]
                    }, null, 2)}
                  </pre>
                </div>

              </div>
            </div>

            <div className="pt-6 border-t border-border dark:border-white/10 mt-6 flex gap-3">
              <a 
                href={`https://etherscan.io/tx/${inspectingTx.hash}`} 
                target="_blank" 
                rel="noreferrer"
                className="flex-1 py-2.5 bg-primary text-white text-center text-xs font-semibold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all dark:bg-surface-tint"
              >
                View on Block Explorer
              </a>
              <button 
                onClick={() => setInspectingTx(null)}
                className="px-4 py-2.5 border border-border rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low transition-all dark:border-white/10 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
