import React from 'react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'security', label: 'Security Center', icon: 'security' },
  { id: 'wallets', label: 'Wallet Management', icon: 'account_balance_wallet' },
  { id: 'transactions', label: 'Transaction Center', icon: 'receipt_long' },
  { id: 'contracts', label: 'Smart Contracts', icon: 'code_blocks' },
  { id: 'apps', label: 'Connected Apps', icon: 'apps' },
  { id: 'analytics', label: 'Admin Analytics', icon: 'analytics' },
  { id: 'profile', label: 'My Profile', icon: 'person' },
];

export default function Sidebar({ activeTab, setActiveTab, onNewTransaction }) {
  return (
    <aside className="w-[280px] h-full fixed left-0 top-0 bg-surface flex flex-col py-base border-r border-border z-50 transition-colors duration-300 dark:bg-inverse-surface dark:border-inverse-surface/30">
      <div className="px-gutter mb-10">
        <h1 className="font-headline-md text-headline-md font-bold text-primary dark:text-inverse-primary">Nexus Protocol</h1>
        <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/75">Enterprise Web3</p>
      </div>
      
      <nav className="flex-1 space-y-1 px-4">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all active:scale-[0.98] ${
                isActive
                  ? 'bg-surface-container-low text-primary font-semibold dark:bg-primary/20 dark:text-inverse-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-lowest dark:text-inverse-on-surface/60 dark:hover:bg-white/5'
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="font-body-md">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-gutter mt-auto pt-8 border-t border-border dark:border-white/10">
        <button
          onClick={onNewTransaction}
          className="w-full py-3 bg-primary text-white rounded-xl font-label-md hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/20 hover:shadow-primary/30 dark:bg-surface-tint dark:shadow-none"
        >
          New Transaction
        </button>
      </div>
    </aside>
  );
}
