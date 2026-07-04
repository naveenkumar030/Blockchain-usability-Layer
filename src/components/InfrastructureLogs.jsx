import React, { useState } from 'react';

export default function InfrastructureLogs({ logs, setLogs, searchQuery }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [expandedLogId, setExpandedLogId] = useState(null);

  // Status Filter options
  const filters = ['All', 'Completed', 'Pending', 'Failed'];

  // Toggle log expansion
  const toggleRow = (id) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  // Filter logs by search query and status tab selection
  const filteredLogs = logs.filter((log) => {
    // Search filter
    const matchesSearch = 
      log.method.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.requestId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.application.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.payload.toLowerCase().includes(searchQuery.toLowerCase());

    // Status filter
    const matchesStatus = 
      statusFilter === 'All' || 
      log.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const getStatusStyle = (status) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return {
          bg: 'bg-success/15 text-success dark:bg-success/20',
          dot: 'bg-success',
          text: 'Completed'
        };
      case 'pending':
        return {
          bg: 'bg-warning/15 text-warning dark:bg-warning/20 animate-pulse',
          dot: 'bg-warning',
          text: 'Pending'
        };
      case 'failed':
        default:
        return {
          bg: 'bg-danger/15 text-danger dark:bg-danger/20',
          dot: 'bg-danger',
          text: 'Failed'
        };
    }
  };

  return (
    <div className="col-span-12 bg-surface border border-border rounded-xl overflow-hidden dark:bg-inverse-surface dark:border-white/10 mt-8">
      {/* Header and Filter Controls */}
      <div className="p-gutter border-b border-border flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-surface-bright dark:bg-white/5 dark:border-white/10">
        <div>
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">Recent Infrastructure Calls</h4>
          <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mt-1">Real-time JSON-RPC operations flowing through the bundler</p>
        </div>
        
        {/* Status filtering tabs */}
        <div className="flex gap-1.5 bg-surface-container/60 p-1 rounded-lg dark:bg-black/20">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                statusFilter === f
                  ? 'bg-surface text-primary shadow-sm dark:bg-white/10 dark:text-white'
                  : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/55 dark:hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low dark:bg-white/5 border-b border-border dark:border-white/10">
            <tr>
              <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Method</th>
              <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Request ID</th>
              <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Application</th>
              <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Status</th>
              <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider dark:text-inverse-on-surface/50">Payload</th>
              <th className="px-gutter py-4 text-label-sm text-outline uppercase tracking-wider text-right dark:text-inverse-on-surface/50">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border dark:divide-white/10">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => {
                const stat = getStatusStyle(log.status);
                const isExpanded = expandedLogId === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <tr 
                      onClick={() => toggleRow(log.id)}
                      className="hover:bg-surface-container-lowest dark:hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <td className="px-gutter py-4">
                        <code className="bg-primary/5 text-primary dark:bg-inverse-primary/10 dark:text-inverse-primary px-2 py-1 rounded text-label-sm font-mono border border-primary/5">
                          {log.method}
                        </code>
                      </td>
                      <td className="px-gutter py-4 text-label-md text-on-surface dark:text-white font-mono">
                        {log.requestId}
                      </td>
                      <td className="px-gutter py-4 text-label-md text-on-surface-variant font-medium dark:text-inverse-on-surface/85">
                        {log.application}
                      </td>
                      <td className="px-gutter py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-label-sm font-semibold ${stat.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${stat.dot}`}></span> 
                          {stat.text}
                        </span>
                      </td>
                      <td className="px-gutter py-4 text-label-sm text-outline dark:text-inverse-on-surface/40 truncate max-w-[200px]">
                        {log.payload}
                      </td>
                      <td className="px-gutter py-4 text-label-sm text-on-surface-variant text-right dark:text-inverse-on-surface/50 flex items-center justify-end gap-1.5">
                        {log.time}
                        <span className="material-symbols-outlined text-[16px] text-outline opacity-60">
                          {isExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                      </td>
                    </tr>

                    {/* Expandable detailed row */}
                    {isExpanded && (
                      <tr className="bg-surface-container-low dark:bg-white/5">
                        <td colSpan="6" className="px-gutter py-4 border-t border-b border-border/60 dark:border-white/10">
                          <div className="text-xs space-y-2 dark:text-inverse-on-surface/80">
                            <h5 className="font-bold text-on-surface dark:text-white">Call Metadata & Parameters</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <p><span className="font-semibold text-outline">Operation ID:</span> {log.id}</p>
                                <p><span className="font-semibold text-outline">Bundler Node IP:</span> 192.168.12.84</p>
                                <p><span className="font-semibold text-outline">Client Hostname:</span> secure-gateway.{log.application.toLowerCase().replace(' ', '')}.io</p>
                              </div>
                              <div>
                                <p><span className="font-semibold text-outline">Gas Limit:</span> 150,000 units</p>
                                <p><span className="font-semibold text-outline">Gas Used:</span> {log.status === 'Completed' ? '122,890' : '0'}</p>
                                <p><span className="font-semibold text-outline">Block Number:</span> {log.status === 'Completed' ? '18,490,201' : 'Pending'}</p>
                              </div>
                            </div>
                            <div className="mt-3">
                              <p className="font-semibold text-outline mb-1">Payload JSON String:</p>
                              <pre className="p-3 bg-black/5 dark:bg-black/45 rounded-lg font-mono text-[11px] overflow-x-auto text-on-surface dark:text-inverse-primary">
                                {JSON.stringify({
                                  jsonrpc: '2.0',
                                  id: Math.floor(Math.random() * 1000),
                                  method: log.method,
                                  params: [
                                    {
                                      sender: "0x8F5...d232",
                                      nonce: "0x01",
                                      initCode: "0x",
                                      callData: "0xa9059cbb000000000000000000000000...",
                                      maxFeePerGas: "0x4a817c800",
                                      maxPriorityFeePerGas: "0x3b9aca00",
                                      paymasterAndData: "0x"
                                    }
                                  ]
                                }, null, 2)}
                              </pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            ) : (
              <tr>
                <td colSpan="6" className="px-gutter py-8 text-center text-on-surface-variant dark:text-inverse-on-surface/50">
                  No matching infrastructure calls found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
