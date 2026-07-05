import React, { useState } from 'react';
import { apiFetch } from '../api';

export default function ProfileView({ user, setUser }) {
  // Profile Fields Form State
  const [name, setName] = useState(user?.name || '');
  const [email] = useState(user?.email || ''); // Readonly
  const [role, setRole] = useState(user?.role || 'Administrator');
  
  // Feedback Messages
  const [saveStatus, setSaveStatus] = useState({ success: false, error: '', loading: false });

  // API Keys state
  const [apiKeys, setApiKeys] = useState([
    { id: '1', name: 'Production Relayer SDK', token: 'nx_live_7a2f...91e4', scope: 'Read/Write', created: '2026-06-12', status: 'Active' },
    { id: '2', name: 'Grafana Telemetry Stream', token: 'nx_live_0b4c...ff02', scope: 'Read-Only', created: '2026-06-28', status: 'Active' }
  ]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyScope, setNewKeyScope] = useState('Read-Only');
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [generatedKeyVisible, setGeneratedKeyVisible] = useState(null);

  // Security center mock logs
  const [sessions] = useState([
    { id: 1, location: 'New York, US', ip: '185.220.101.4', device: 'Chrome / Windows 11', status: 'Active now' },
    { id: 2, location: 'London, UK', ip: '10.0.0.4', device: 'Firefox / macOS', status: '1 hour ago' },
    { id: 3, location: 'Tokyo, JP', ip: '192.168.12.84', device: 'Brave / Linux', status: '2 days ago' }
  ]);

  const getInitials = (nameStr) => {
    if (!nameStr) return 'A';
    const parts = nameStr.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  };

  // Handle Profile Update submit
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaveStatus({ success: false, error: '', loading: true });

    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          email,
          name,
          avatar: '', // Clear profile image
          role
        })
      });

      if (res.status === 'success') {
        const updatedUser = {
          ...user,
          name: res.user.name,
          avatar: '',
          role: res.user.role
        };
        setUser(updatedUser);
        localStorage.setItem('nexus_user', JSON.stringify(updatedUser));
        setSaveStatus({ success: true, error: '', loading: false });
        setTimeout(() => setSaveStatus(prev => ({ ...prev, success: false })), 3000);
      } else {
        throw new Error('Profile update failed');
      }
    } catch (err) {
      setSaveStatus({ success: false, error: err.message || 'Failed to update profile.', loading: false });
    }
  };

  // Generate API key
  const handleGenerateApiKey = (e) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    const randomHex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const fullToken = `nx_live_${randomHex}`;
    const displayToken = `nx_live_${randomHex.slice(0, 4)}...${randomHex.slice(-4)}`;

    const newKey = {
      id: Math.random().toString(),
      name: newKeyName,
      token: displayToken,
      scope: newKeyScope,
      created: new Date().toISOString().split('T')[0],
      status: 'Active'
    };

    setApiKeys(prev => [newKey, ...prev]);
    setGeneratedKeyVisible(fullToken);
    setNewKeyName('');
  };

  // Revoke API key
  const handleRevokeKey = (id) => {
    setApiKeys(prev => prev.filter(key => key.id !== id));
  };

  // Copy API key
  const handleCopyKey = (keyId, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKeyId(keyId);
    setTimeout(() => setCopiedKeyId(null), 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Header */}
      <div>
        <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">My Profile</h2>
        <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
          Manage your enterprise administrative identity, visual settings, and telemetry API tokens.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-8">
        
        {/* Profile Card & Info Form */}
        <div className="col-span-12 lg:col-span-8 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-6">Identity Settings</h4>
            
            <form onSubmit={handleUpdateProfile} className="space-y-6">

              {/* Form Input Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Account Email (Readonly)</label>
                  <input
                    type="email"
                    disabled
                    value={email}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-surface-container-low dark:bg-white/5 dark:border-white/10 text-outline cursor-not-allowed outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Designated Job Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  >
                    <option value="Administrator">Administrator</option>
                    <option value="Security Auditor">Security Auditor</option>
                    <option value="Operations Engineer">Operations Engineer</option>
                    <option value="Treasury Manager">Treasury Manager</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Assigned Organization</label>
                  <input
                    type="text"
                    disabled
                    value="Nexus Labs Enterprise"
                    className="w-full rounded-xl border border-border p-3 text-xs bg-surface-container-low dark:bg-white/5 dark:border-white/10 text-outline cursor-not-allowed outline-none"
                  />
                </div>
              </div>

              {/* Status and button */}
              <div className="flex items-center gap-4 pt-4">
                <button
                  type="submit"
                  disabled={saveStatus.loading}
                  className="px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:opacity-95 active:scale-[0.98] transition-all shadow-md shadow-primary/10 dark:bg-surface-tint"
                >
                  {saveStatus.loading ? 'Saving Identity...' : 'Save Profile Changes'}
                </button>
                {saveStatus.success && (
                  <span className="text-success text-xs font-semibold flex items-center gap-1 animate-in fade-in duration-200">
                    <span className="material-symbols-outlined text-[18px]">check_circle</span> Profile changes saved successfully!
                  </span>
                )}
                {saveStatus.error && (
                  <span className="text-error text-xs font-semibold flex items-center gap-1 animate-in fade-in duration-200">
                    <span className="material-symbols-outlined text-[18px]">error</span> {saveStatus.error}
                  </span>
                )}
              </div>

            </form>
          </div>
        </div>

        {/* Dynamic Visual Initials Card */}
        <div className="col-span-12 lg:col-span-4 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between shadow-lg">
          <div className="text-center py-6 flex flex-col items-center">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary rounded-full blur opacity-25 group-hover:opacity-40 transition duration-500"></div>
              <div className="relative h-28 w-28 rounded-full border-4 border-white dark:border-[#213145] bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-3xl shadow-xl transition-all duration-300">
                {getInitials(name)}
              </div>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface dark:text-white mt-4 font-bold">{name || 'Unnamed Admin'}</h3>
            <p className="text-xs font-semibold text-primary dark:text-inverse-primary uppercase tracking-widest mt-1.5">{role}</p>
            <span className="mt-3 px-3 py-1 bg-surface-container text-on-surface-variant dark:bg-white/10 dark:text-white/80 rounded-full text-[10px] font-bold uppercase tracking-wider">
              Level 3 Security Clearance
            </span>
          </div>

          <div className="border-t border-border dark:border-white/10 pt-6 mt-6 space-y-4">
            <div className="flex justify-between items-center text-xs">
              <span className="text-outline font-semibold">MFA Authentication</span>
              <span className="text-success font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-success"></span> OTP Active
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-outline font-semibold">Node Operator ID</span>
              <code className="font-mono text-outline dark:text-inverse-on-surface/50">nx-op-9018-b2</code>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-outline font-semibold">Status Code</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-success/15 text-success">
                Authenticated
              </span>
            </div>
          </div>
        </div>

        {/* API Tokens Manager */}
        <div className="col-span-12 lg:col-span-8 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">API Access Tokens</h4>
              <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50">Generate cryptographic tokens for indexers, Grafana plugins, or RPC nodes.</p>
            </div>
          </div>

          {/* Table of keys */}
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-surface-container-low dark:bg-white/5 border-b border-border dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 font-semibold text-outline uppercase">Key Name</th>
                  <th className="px-4 py-3 font-semibold text-outline uppercase">Token</th>
                  <th className="px-4 py-3 font-semibold text-outline uppercase">Scope</th>
                  <th className="px-4 py-3 font-semibold text-outline uppercase">Created</th>
                  <th className="px-4 py-3 font-semibold text-outline uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-white/10">
                {apiKeys.map((key) => (
                  <tr key={key.id} className="hover:bg-surface-container-lowest dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3.5 font-semibold text-on-surface dark:text-white">{key.name}</td>
                    <td className="px-4 py-3.5 font-mono text-primary dark:text-inverse-primary">{key.token}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        key.scope === 'Read/Write' 
                          ? 'bg-primary/10 text-primary dark:bg-inverse-primary/20 dark:text-inverse-primary' 
                          : 'bg-surface-container text-on-surface-variant dark:bg-white/10 dark:text-white/70'
                      }`}>
                        {key.scope}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-on-surface-variant dark:text-inverse-on-surface/40">{key.created}</td>
                    <td className="px-4 py-3.5 text-right">
                      <button 
                        onClick={() => handleRevokeKey(key.id)}
                        className="text-error hover:underline font-semibold border-none bg-transparent cursor-pointer"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Display newly generated key if any */}
          {generatedKeyVisible && (
            <div className="bg-success/5 border border-success/20 rounded-xl p-4 mb-6 flex justify-between items-center animate-in zoom-in-95 duration-200">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-success uppercase tracking-wider block">Generated Token (Save now - hidden on refresh)</span>
                <code className="font-mono text-sm font-bold text-success break-all select-all">{generatedKeyVisible}</code>
              </div>
              <button
                type="button"
                onClick={() => handleCopyKey('gen', generatedKeyVisible)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-success text-white text-xs font-semibold rounded-lg hover:opacity-90 transition-all cursor-pointer border-none"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {copiedKeyId === 'gen' ? 'check' : 'content_copy'}
                </span>
                {copiedKeyId === 'gen' ? 'Copied!' : 'Copy Key'}
              </button>
            </div>
          )}

          {/* Key Generator Form */}
          <form onSubmit={handleGenerateApiKey} className="bg-surface-container-low dark:bg-white/5 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 space-y-1.5 w-full">
              <label className="text-[11px] font-semibold text-outline uppercase tracking-wider">New Token Description</label>
              <input
                type="text"
                required
                placeholder="e.g. Mainnet Node Explorer"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                className="w-full rounded-xl border border-border p-2.5 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
              />
            </div>
            <div className="w-full md:w-44 space-y-1.5">
              <label className="text-[11px] font-semibold text-outline uppercase tracking-wider">Access Scope</label>
              <select
                value={newKeyScope}
                onChange={(e) => setNewKeyScope(e.target.value)}
                className="w-full rounded-xl border border-border p-2.5 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
              >
                <option value="Read-Only">Read-Only</option>
                <option value="Read/Write">Read/Write</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full md:w-auto px-5 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-all dark:bg-surface-tint whitespace-nowrap border-none cursor-pointer"
            >
              Generate Token
            </button>
          </form>
        </div>

        {/* Security Audit Session History */}
        <div className="col-span-12 lg:col-span-4 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-6">Recent Session Activity</h4>
          <div className="space-y-4">
            {sessions.map((sess) => (
              <div key={sess.id} className="p-3 bg-surface-container-low dark:bg-white/5 rounded-xl border border-border/30 dark:border-white/5 flex flex-col justify-between text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-on-surface dark:text-white">{sess.location}</span>
                  <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold ${
                    sess.status.includes('Active') 
                      ? 'bg-success/10 text-success' 
                      : 'bg-on-surface-variant/10 text-on-surface-variant dark:bg-white/10 dark:text-white/70'
                  }`}>
                    {sess.status}
                  </span>
                </div>
                <div className="flex justify-between items-center text-outline dark:text-inverse-on-surface/50 text-[11px]">
                  <span>IP: {sess.ip}</span>
                  <span>{sess.device}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
