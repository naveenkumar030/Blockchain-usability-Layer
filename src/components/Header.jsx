import React, { useState, useEffect } from 'react';

export default function Header({ 
  searchQuery, 
  setSearchQuery, 
  walletAddress, 
  connectWallet, 
  disconnectWallet, 
  darkMode, 
  toggleDarkMode, 
  onLogout, 
  userProfile,
  onProfileClick
}) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const getInitials = (name) => {
    if (!name) return 'A';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  };
  
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'Gas usage spiked above 80% on Mainnet Relayer', time: '12m ago', read: false },
    { id: 2, text: 'Transaction 0x72...1a9e completed successfully', time: '14m ago', read: true },
    { id: 3, text: 'New API client: "Yield Protocol Admin" registered', time: '1h ago', read: true },
  ]);

  useEffect(() => {
    const fetchNewsForNotifications = async () => {
      try {
        const response = await fetch('https://newsdata.io/api/1/news?apikey=pub_fd89d01764a344a5859cc218a8801622&q=crypto&language=en');
        const data = await response.json();
        if (data.status === 'success' && data.results.length > 0) {
          const topNews = data.results.slice(0, 2).map((article, idx) => ({
            id: `news-${idx}`,
            text: `Market Alert: ${article.title}`,
            time: 'Just now',
            read: false,
            link: article.link
          }));
          
          setNotifications(prev => [...topNews, ...prev]);
        }
      } catch (err) {
        console.error('Failed to fetch news for notifications:', err);
      }
    };
    fetchNewsForNotifications();
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="h-20 fixed left-[280px] right-0 top-0 bg-surface border-b border-border px-gutter flex items-center justify-between z-40 transition-colors duration-300 dark:bg-inverse-surface dark:border-inverse-surface/30">
      
      {/* Search Input bar */}
      <div className="relative w-80">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline dark:text-inverse-on-surface/40">
          search
        </span>
        <input 
          type="text"
          placeholder="Search logs, hashes, IPs, or assets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-xs pl-11 pr-4 py-2.5 rounded-xl border border-border bg-background outline-none transition-all focus:border-primary dark:bg-black/20 dark:border-white/10 dark:text-white dark:focus:border-inverse-primary"
        />
      </div>

      {/* Action panel */}
      <div className="flex items-center gap-6">
        
        {/* Toggle Dark Mode */}
        <button 
          onClick={toggleDarkMode}
          className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all rounded-lg dark:text-inverse-on-surface/75 dark:hover:text-white dark:hover:bg-white/5 cursor-pointer"
          title="Toggle UI Theme"
        >
          <span className="material-symbols-outlined text-[20px]">
            {darkMode ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all rounded-lg relative dark:text-inverse-on-surface/75 dark:hover:text-white dark:hover:bg-white/5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full ring-2 ring-white dark:ring-[#213145]"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-surface border border-border rounded-xl shadow-xl py-2 z-50 dark:bg-[#15273e] dark:border-white/10 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-2 border-b border-border flex justify-between items-center dark:border-white/10">
                <span className="font-semibold text-label-md text-on-surface dark:text-white">Recent Alerts</span>
                <span 
                  onClick={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                  className="text-[10px] text-primary dark:text-inverse-primary font-bold cursor-pointer uppercase hover:underline"
                >
                  Mark all read
                </span>
              </div>
              <div className="divide-y divide-border dark:divide-white/10 max-h-64 overflow-y-auto">
                {notifications.map((notif) => (
                  <a 
                    key={notif.id} 
                    href={notif.link || '#'} 
                    target={notif.link ? '_blank' : '_self'}
                    rel={notif.link ? 'noopener noreferrer' : ''}
                    onClick={() => {
                      if (!notif.read) {
                        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
                      }
                    }}
                    className={`block p-4 hover:bg-surface-container-lowest transition-colors dark:hover:bg-white/5 ${!notif.read ? 'bg-primary/5 dark:bg-primary/10' : ''}`}
                  >
                    <p className="text-xs text-on-surface dark:text-white/90 leading-normal">{notif.text}</p>
                    <span className="text-[10px] text-outline mt-1 block dark:text-inverse-on-surface/40">{notif.time}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Wallet Address Status */}
        {walletAddress ? (
          <button 
            onClick={disconnectWallet}
            className="flex items-center gap-2 px-4 py-2 bg-success/10 text-success border border-success/15 hover:bg-success/15 transition-all text-xs font-semibold rounded-xl dark:bg-success/20 cursor-pointer"
            title="Disconnect Safe Wallet"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            <span>{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
          </button>
        ) : (
          <button 
            onClick={connectWallet}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/10 dark:bg-surface-tint dark:shadow-none cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
            <span>Connect Wallet</span>
          </button>
        )
        }

        {/* Profile Avatar with drop-down */}
        <div className="relative">
          <div 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-xs bg-gradient-to-br from-primary to-secondary text-white border border-primary/20 dark:border-white/10 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:shadow-md group-hover:shadow-primary/10">
              {getInitials(userProfile?.name)}
            </div>
            <span className="hidden md:inline text-xs font-semibold text-on-surface-variant dark:text-inverse-on-surface/85 group-hover:text-primary dark:group-hover:text-inverse-primary">
              {userProfile?.name}
            </span>
          </div>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-52 bg-surface border border-border rounded-xl shadow-xl py-2 z-50 dark:bg-[#15273e] dark:border-white/10 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-2 border-b border-border dark:border-white/10">
                <p className="font-semibold text-label-md text-on-surface dark:text-white leading-none truncate">{userProfile?.name}</p>
                <span className="text-[10px] text-on-surface-variant dark:text-inverse-on-surface/50 mt-1 block truncate">{userProfile?.email}</span>
              </div>
              <button 
                onClick={() => {
                  setShowProfileMenu(false);
                  onProfileClick();
                }}
                className="w-full text-left px-4 py-2 hover:bg-surface-container-low text-label-md text-on-surface dark:text-white dark:hover:bg-white/5"
              >
                My Profile
              </button>
              <button className="w-full text-left px-4 py-2 hover:bg-surface-container-low text-label-md text-on-surface dark:text-white dark:hover:bg-white/5">
                API Keys
              </button>
              <button 
                onClick={onLogout}
                className="w-full text-left px-4 py-2 hover:bg-danger/10 text-label-md text-danger font-semibold flex items-center gap-1 border-t border-border dark:border-white/10 dark:hover:bg-danger/25"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
