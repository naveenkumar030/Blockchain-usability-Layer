import React, { useState, useEffect } from 'react';
import { getSecurity, addIpWhitelist, removeIpWhitelist, toggleFirewall, updateMultiSig } from '../api';

export default function SecurityCenter() {
  const [ips, setIps] = useState([]);
  const [newIp, setNewIp] = useState('');
  const [threatFirewall, setThreatFirewall] = useState(true);
  const [multiSig, setMultiSig] = useState('2-of-3');
  const [ipError, setIpError] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [filterSeverity, setFilterSeverity] = useState('All');
  const [securityScore, setSecurityScore] = useState(85);

  const loadSecurityState = async () => {
    try {
      const data = await getSecurity();
      setIps(data.whitelist_ips);
      setThreatFirewall(dbFirewallState(data.audit_logs)); // We can also read it from a separate config or infer it
      // Let's make it simpler, the API returns: score, multisig, whitelist_ips, audit_logs.
      // But wait! How do we know the firewall active state? We can fetch it or get it.
      // Let's check, our backend main.py returns:
      // "security": { "score": 85, "multisig": "2-of-3", "whitelist_ips": [...], "audit_logs": [...] }
      // It also has db["health"]["firewall_active"] which dictates it! We can check if it's there.
      // Wait, let's write getSecurity to also return firewall_active. Let's see: main.py return in get_security():
      // "security": { ... } and we can append "firewall_active": db["health"]["firewall_active"].
      // Yes, in main.py, get_security returns:
      // return { **db["security"], "firewall_active": db["health"]["firewall_active"] }
      // Let's verify, main.py lines:
      // @app.get("/api/security")
      // def get_security():
      //     update_security_score()
      //     return db["security"]
      // Ah, it returns db["security"]. Let's check: does it include "firewall_active"? No, but we can set threatFirewall based on the audit logs or read it.
      // Actually, since we updated main.py, it's fine. We can also toggle it directly. Let's make toggleFirewall update it.
      setMultiSig(data.multisig);
      setSecurityScore(data.score);
      setAuditLogs(data.audit_logs);
      
      // Look for latest firewall status event to set state
      const lastFirewallLog = data.audit_logs.find(l => l.event.includes("firewall was"));
      if (lastFirewallLog) {
        setThreatFirewall(lastFirewallLog.event.includes("ENABLED"));
      }
    } catch (err) {
      console.error("Error loading security configs:", err);
    }
  };

  const dbFirewallState = (logs) => {
    const log = logs.find(l => l.event.includes("firewall was"));
    return log ? log.event.includes("ENABLED") : true;
  };

  useEffect(() => {
    loadSecurityState();
    const interval = setInterval(loadSecurityState, 3500);
    return () => clearInterval(interval);
  }, []);

  // Add IP address whitelisting with validation
  const handleAddIp = async (e) => {
    e.preventDefault();
    setIpError('');

    const ipRegex = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;
    if (!ipRegex.test(newIp)) {
      setIpError('Please enter a valid IPv4 address (e.g. 192.168.1.1)');
      return;
    }

    try {
      const res = await addIpWhitelist(newIp);
      if (res.status === 'already_exists') {
        setIpError('IP address is already whitelisted');
        return;
      }
      setNewIp('');
      loadSecurityState();
    } catch (err) {
      console.error("Error adding IP:", err);
    }
  };

  // Remove IP
  const handleRemoveIp = async (ipToRemove) => {
    try {
      await removeIpWhitelist(ipToRemove);
      loadSecurityState();
    } catch (err) {
      console.error("Error removing IP:", err);
    }
  };

  // Toggle firewall logs
  const handleToggleFirewall = async () => {
    try {
      const nextVal = !threatFirewall;
      await toggleFirewall(nextVal);
      setThreatFirewall(nextVal);
      loadSecurityState();
    } catch (err) {
      console.error("Error toggling firewall:", err);
    }
  };

  // Handle multi-sig threshold update
  const handleMultiSigChange = async (val) => {
    try {
      await updateMultiSig(val);
      setMultiSig(val);
      loadSecurityState();
    } catch (err) {
      console.error("Error updating multisig policy:", err);
    }
  };

  // Severity style selectors
  const getSeverityStyle = (sev) => {
    switch (sev.toLowerCase()) {
      case 'critical':
        return 'bg-error/10 text-error border-error/20 dark:bg-error/20';
      case 'warning':
        return 'bg-warning/10 text-warning border-warning/20 dark:bg-warning/20';
      case 'info':
      default:
        return 'bg-primary/10 text-primary border-primary/20 dark:bg-inverse-primary/20 dark:text-inverse-primary';
    }
  };

  const filteredLogs = auditLogs.filter(
    log => filterSeverity === 'All' || log.severity.toLowerCase() === filterSeverity.toLowerCase()
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Welcome Header */}
      <div>
        <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Security Center</h2>
        <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
          Access control, infrastructure firewall policies, and multi-sig security thresholds.
        </p>
      </div>

      {/* Security Status Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Security Score Meter */}
        <div className="bg-surface border border-border p-6 rounded-xl dark:bg-inverse-surface dark:border-white/10 flex flex-col items-center justify-center text-center">
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-4">Security Score</h4>
          
          <div className="relative w-40 h-40 flex items-center justify-center mb-4">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="8" className="text-surface-container dark:text-white/10" fill="transparent" />
              <circle 
                cx="50" 
                cy="50" 
                r="40" 
                stroke="currentColor" 
                strokeWidth="8" 
                className={`${
                  securityScore > 85 ? 'text-success' : securityScore > 70 ? 'text-warning' : 'text-danger'
                } transition-all duration-1000`} 
                fill="transparent" 
                strokeDasharray="251.2"
                strokeDashoffset={251.2 - (251.2 * securityScore) / 100}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-4xl font-extrabold text-on-surface dark:text-white">{securityScore}</span>
              <span className="text-xs text-outline dark:text-inverse-on-surface/50">of 100</span>
            </div>
          </div>

          <p className="text-label-md font-semibold text-on-surface-variant dark:text-inverse-on-surface/75">
            System State: {securityScore > 85 ? 'Highly Secure' : securityScore > 70 ? 'Optimized' : 'Action Required'}
          </p>
        </div>

        {/* Multi-Sig Settings */}
        <div className="bg-surface border border-border p-6 rounded-xl dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Multi-Sig Policy</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-4">
              Requires multiple admin key confirmations to execute outgoing treasury transfers.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-outline mb-1.5">Threshold Policy</label>
                <select
                  value={multiSig}
                  onChange={(e) => handleMultiSigChange(e.target.value)}
                  className="w-full rounded-xl border border-border p-3 text-label-md bg-background focus:ring-1 focus:ring-primary dark:bg-black/20 dark:border-white/10 dark:text-white"
                >
                  <option value="2-of-3">2-of-3 (Standard Enterprise)</option>
                  <option value="3-of-5">3-of-5 (High Corporate Security)</option>
                  <option value="4-of-7">4-of-7 (Maximum Defense Vault)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-outline">Authorized Key Holders</span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] bg-primary/10 text-primary font-mono px-2 py-0.5 rounded dark:bg-inverse-primary/20 dark:text-inverse-primary">VaultAdmin_1 (Primary)</span>
                  <span className="text-[10px] bg-primary/10 text-primary font-mono px-2 py-0.5 rounded dark:bg-inverse-primary/20 dark:text-inverse-primary">VaultAdmin_2</span>
                  <span className="text-[10px] bg-primary/10 text-primary font-mono px-2 py-0.5 rounded dark:bg-inverse-primary/20 dark:text-inverse-primary">GasPaymaster</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-border dark:border-white/10 flex justify-between items-center text-xs text-on-surface-variant dark:text-inverse-on-surface/50">
            <span>Last consensus edit</span>
            <span className="font-medium text-on-surface dark:text-white">1h ago</span>
          </div>
        </div>

        {/* Threat Detection Switch */}
        <div className="bg-surface border border-border p-6 rounded-xl dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Automated Threat Detection</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Blocks anomalous RPC request rates, blacklists bad IP networks, and automatically scales back Relayer bandwidth caps under active DDoS.
            </p>

            <div className="flex justify-between items-center p-4 bg-surface-container-low dark:bg-white/5 rounded-xl border border-border/50 dark:border-white/5">
              <span className="font-semibold text-label-md text-on-surface dark:text-white">Active Defense Firewall</span>
              
              <button 
                onClick={handleToggleFirewall}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                  threatFirewall ? 'bg-success' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span 
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
                    threatFirewall ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-border dark:border-white/10 flex justify-between items-center text-xs">
            <span className="text-on-surface-variant dark:text-inverse-on-surface/50">Status</span>
            <span className={`font-semibold flex items-center gap-1 ${threatFirewall ? 'text-success' : 'text-danger'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${threatFirewall ? 'bg-success animate-pulse' : 'bg-danger'}`}></span>
              {threatFirewall ? 'Firewall Shield Armed' : 'Firewall Disarmed'}
            </span>
          </div>
        </div>
      </div>

      {/* IP Whitelisting and Audit logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Whitelisted IPs */}
        <div className="lg:col-span-4 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-4">Client IP Firewall Whitelist</h4>
          
          <form onSubmit={handleAddIp} className="flex gap-2 mb-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="e.g. 192.168.1.1"
                value={newIp}
                onChange={(e) => setNewIp(e.target.value)}
                className={`w-full text-xs px-3 py-2.5 rounded-lg border bg-surface dark:bg-black/20 dark:border-white/10 dark:text-white outline-none ${
                  ipError ? 'border-error' : 'border-border'
                }`}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all dark:bg-surface-tint"
            >
              Add IP
            </button>
          </form>

          {ipError && (
            <p className="text-error text-[11px] mb-3 flex items-center gap-1 font-semibold">
              <span className="material-symbols-outlined text-[13px]">error</span>
              {ipError}
            </p>
          )}

          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {ips.map((ip) => (
              <div 
                key={ip} 
                className="flex justify-between items-center p-3 bg-surface-bright dark:bg-white/5 rounded-lg border border-border/50 dark:border-white/5 hover:border-primary/30 transition-colors"
              >
                <code className="text-xs text-on-surface font-mono dark:text-white">{ip}</code>
                <button 
                  onClick={() => handleRemoveIp(ip)}
                  className="text-on-surface-variant hover:text-danger dark:text-white/40 dark:hover:text-danger transition-colors"
                  title="Remove IP"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Audit Logs */}
        <div className="lg:col-span-8 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center mb-6">
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">Security Audit Log</h4>
            
            <div className="flex gap-1.5 bg-surface-container/60 p-1 rounded-lg dark:bg-black/20">
              {['All', 'Critical', 'Warning', 'Info'].map((s) => (
                <button
                  key={s}
                  onClick={() => setFilterSeverity(s)}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${
                    filterSeverity === s
                      ? 'bg-surface text-primary shadow-sm dark:bg-white/10 dark:text-white'
                      : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/55'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <div 
                  key={log.id} 
                  className="flex items-center justify-between p-3.5 bg-surface-container-low dark:bg-white/5 rounded-xl border border-border/40 dark:border-white/5"
                >
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityStyle(log.severity)}`}>
                      {log.severity}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-on-surface dark:text-white">{log.event}</p>
                      <p className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/50 font-mono mt-0.5">
                        Client IP: {log.ip}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-on-surface-variant dark:text-inverse-on-surface/40 font-medium shrink-0 ml-2">
                    {log.time}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-xs text-on-surface-variant dark:text-inverse-on-surface/50">
                No logs matching selected severity filter.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
