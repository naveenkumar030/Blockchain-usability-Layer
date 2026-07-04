import React, { useState } from 'react';

export default function Header({ 
  searchQuery, 
  setSearchQuery, 
  walletAddress, 
  connectWallet, 
  disconnectWallet,
  darkMode,
  toggleDarkMode,
  onLogout,
  userProfile
}) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const mockNotifications = [
    { id: 1, text: 'Gas usage spiked above 80% on Mainnet Relayer', time: '12m ago', read: false },
    { id: 2, text: 'Transaction 0x72...1a9e completed successfully', time: '14m ago', read: true },
    { id: 3, text: 'New API client: "Yield Protocol Admin" registered', time: '1h ago', read: true },
  ];

  return (
    <header className="fixed top-0 right-0 w-[calc(100%-280px)] h-16 flex justify-between items-center px-gutter z-40 bg-surface/80 backdrop-blur-md border-b border-border transition-colors duration-300 dark:bg-inverse-surface/90 dark:border-white/10">
      {/* Search Bar */}
      <div className="flex items-center bg-surface-container-lowest border border-border px-4 py-2 rounded-xl w-96 focus-within:border-primary transition-colors dark:bg-black/20 dark:border-white/10 dark:focus-within:border-inverse-primary">
        <span className="material-symbols-outlined text-outline dark:text-inverse-on-surface/50">search</span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search protocol activity..."
          className="bg-transparent border-none outline-none focus:ring-0 text-label-md w-full ml-2 text-on-surface dark:text-white placeholder-outline dark:placeholder-inverse-on-surface/40"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="text-outline hover:text-primary dark:text-white/40 dark:hover:text-white">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>

      {/* Actions and Profile */}
      <div className="flex items-center gap-4 relative">
        {/* Theme Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 text-on-surface-variant hover:text-primary transition-colors active:opacity-80 dark:text-inverse-on-surface/70 dark:hover:text-inverse-primary"
          title="Toggle Dark Mode"
        >
          <span className="material-symbols-outlined">
            {darkMode ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-on-surface-variant hover:text-primary transition-colors active:opacity-80 relative dark:text-inverse-on-surface/70 dark:hover:text-inverse-primary"
          >
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-error rounded-full ring-2 ring-surface dark:ring-inverse-surface"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-surface border border-border rounded-xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200 dark:bg-inverse-surface dark:border-white/10">
              <div className="px-4 py-2 border-b border-border flex justify-between items-center dark:border-white/10">
                <span className="font-semibold text-label-md text-on-surface dark:text-white">Notifications</span>
                <span className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-full dark:bg-inverse-primary/20 dark:text-inverse-primary">3 New</span>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {mockNotifications.map((notif) => (
                  <div key={notif.id} className="px-4 py-3 hover:bg-surface-container-low transition-colors border-b border-border/50 last:border-0 flex gap-2 dark:hover:bg-white/5 dark:border-white/5">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${notif.read ? 'bg-transparent' : 'bg-primary dark:bg-inverse-primary'}`}></div>
                    <div>
                      <p className="text-[13px] text-on-surface dark:text-white/90 leading-tight">{notif.text}</p>
                      <span className="text-[11px] text-on-surface-variant dark:text-inverse-on-surface/50 mt-1 block">{notif.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Settings button */}
        <button className="p-2 text-on-surface-variant hover:text-primary transition-colors active:opacity-80 dark:text-inverse-on-surface/70 dark:hover:text-inverse-primary">
          <span className="material-symbols-outlined">settings</span>
        </button>

        <div className="h-8 w-px bg-border mx-2 dark:bg-white/10"></div>

        {/* Connect Wallet */}
        {walletAddress ? (
          <div className="flex items-center gap-2">
            <button
              onClick={disconnectWallet}
              className="flex items-center gap-2 bg-success/10 text-success border border-success/20 px-4 py-2 rounded-lg font-label-md hover:bg-danger/10 hover:text-danger hover:border-danger/20 transition-all active:opacity-80"
              title="Click to disconnect"
            >
              <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
              <span>{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
            </button>
          </div>
        ) : (
          <button
            onClick={connectWallet}
            className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-lg font-label-md hover:bg-primary/20 transition-all active:opacity-80 dark:bg-inverse-primary/10 dark:text-inverse-primary dark:hover:bg-inverse-primary/20"
          >
            <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
            <span>Connect Wallet</span>
          </button>
        )}

        {/* Profile Avatar with drop-down */}
        <div className="relative">
          <div 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <img
              className="h-10 w-10 rounded-full border border-border object-cover group-hover:border-primary transition-all dark:border-white/10"
              alt="User profile"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCABECwV4ShFr8JTQ1V104Fg8xDXdzF-osqt-DdjEM8ZABzqO9gaT7KbpeoPJXA1JzYyIYZ4VB4O0f2YNwqEONdf76PZxz6DIsXYhgj0j7THDTWTL1L0uUEr11U27keE1dqzI6wIRPfrHZU0AtHj06MANR_XNLoreokKp2XbtDZ6jQpTSB-Gt3QMeSUBZf-GBc_AUMYFchDSKsszZSAh2hOQJgjAhQcqNZGSZ52gVcMrppY_hlc901M2g"
            />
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
              <button className="w-full text-left px-4 py-2 hover:bg-surface-container-low text-label-md text-on-surface dark:text-white dark:hover:bg-white/5">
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
