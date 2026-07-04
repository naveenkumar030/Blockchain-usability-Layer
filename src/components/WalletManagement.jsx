import React, { useState, useEffect } from 'react';
import { getWallets, provisionWallet, transferAssets } from '../api';

export default function WalletManagement({ onTransactionGenerated }) {
  const [accounts, setAccounts] = useState([]);
  
  // Transfer Form State
  const [fromWallet, setFromWallet] = useState('treasury');
  const [toWallet, setToWallet] = useState('gas');
  const [customToAddress, setCustomToAddress] = useState('');
  const [asset, setAsset] = useState('ETH');
  const [amount, setAmount] = useState('');
  
  // Safe Wallet Form State
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [newWalletLabel, setNewWalletLabel] = useState('');
  const [newWalletEth, setNewWalletEth] = useState('');

  // Transfer Feedback State
  const [txState, setTxState] = useState({ loading: false, success: false, error: '' });

  // Get current account helper
  const getAccount = (id) => accounts.find(acc => acc.id === id);

  const fetchWalletsData = async () => {
    try {
      const data = await getWallets();
      setAccounts(data);
    } catch (err) {
      console.error("Error loading wallets:", err);
    }
  };

  useEffect(() => {
    fetchWalletsData();
    const interval = setInterval(fetchWalletsData, 4000);
    return () => clearInterval(interval);
  }, []);

  // Handle Asset Transfer
  const handleTransfer = async (e) => {
    e.preventDefault();
    setTxState({ loading: false, success: false, error: '' });

    const source = getAccount(fromWallet);
    const transferAmount = parseFloat(amount);

    if (isNaN(transferAmount) || transferAmount <= 0) {
      setTxState({ loading: false, success: false, error: 'Please enter a valid transfer amount.' });
      return;
    }

    if (source.balances[asset] < transferAmount) {
      setTxState({ loading: false, success: false, error: `Insufficient ${asset} balance in source wallet.` });
      return;
    }

    if (fromWallet === toWallet && toWallet !== 'external') {
      setTxState({ loading: false, success: false, error: 'Source and destination wallets must be different.' });
      return;
    }

    setTxState({ loading: true, success: false, error: '' });

    try {
      const destTarget = toWallet === 'external' ? 'external' : toWallet;
      await transferAssets(fromWallet, destTarget, customToAddress, asset, transferAmount);
      
      // Notify parent to fetch logs/ledger/metrics
      onTransactionGenerated();

      setTxState({ loading: false, success: true, error: '' });
      setAmount('');
      setCustomToAddress('');
      fetchWalletsData();

      setTimeout(() => {
        setTxState(prev => ({ ...prev, success: false }));
      }, 4000);

    } catch (err) {
      setTxState({ loading: false, success: false, error: err.message || 'Transfer failed' });
    }
  };

  // Handle Safe Account Creation
  const handleCreateWallet = async (e) => {
    e.preventDefault();
    if (!newWalletLabel.trim()) return;
    
    const initialEth = parseFloat(newWalletEth) || 0;
    
    try {
      await provisionWallet(newWalletLabel, initialEth);
      setNewWalletLabel('');
      setNewWalletEth('');
      setShowAddWallet(false);
      
      // Refresh wallets and inform parent
      onTransactionGenerated();
      fetchWalletsData();
    } catch (err) {
      console.error("Provision failed:", err);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Wallet Management</h2>
          <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
            Manage institutional smart wallets, transfer assets, and provision new vaults.
          </p>
        </div>
        <button
          onClick={() => setShowAddWallet(!showAddWallet)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-label-md font-semibold hover:opacity-90 active:scale-[0.98] transition-all dark:bg-surface-tint"
        >
          <span className="material-symbols-outlined text-[20px]">add_card</span>
          Provision Safe Vault
        </button>
      </div>

      {/* Account Creation Modal Inline */}
      {showAddWallet && (
        <div className="p-gutter bg-surface border border-border rounded-xl dark:bg-inverse-surface dark:border-white/10 animate-in slide-in-from-top-4 duration-300">
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-4">Provision Safe Account</h4>
          <form onSubmit={handleCreateWallet} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-outline mb-1.5">Vault Label</label>
              <input
                type="text"
                placeholder="e.g. Developer Reserve"
                value={newWalletLabel}
                onChange={(e) => setNewWalletLabel(e.target.value)}
                required
                className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-surface dark:bg-black/20 dark:border-white/10 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-outline mb-1.5">Initial ETH Funding</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={newWalletEth}
                onChange={(e) => setNewWalletEth(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-surface dark:bg-black/20 dark:border-white/10 dark:text-white outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-primary text-white text-xs font-bold rounded-lg hover:opacity-90 transition-all"
              >
                Provision Account
              </button>
              <button
                type="button"
                onClick={() => setShowAddWallet(false)}
                className="px-4 py-2.5 border border-border rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low transition-all dark:border-white/10"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Portfolios Vaults Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {accounts.map((acc) => (
          <div key={acc.id} className="bg-surface border border-border p-6 rounded-xl dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between hover:border-primary/40 transition-colors">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="font-semibold text-label-md text-on-surface dark:text-white">{acc.label}</span>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-mono dark:bg-inverse-primary/20 dark:text-inverse-primary">
                  {acc.id === 'treasury' ? 'Vault' : 'Paymaster'}
                </span>
              </div>
              <p className="text-[11px] font-mono bg-surface-container-low px-2 py-1 rounded text-on-surface-variant select-all truncate dark:bg-black/20 dark:text-inverse-on-surface/50 mb-4" title={acc.address}>
                {acc.address.slice(0, 12)}...{acc.address.slice(-10)}
              </p>

              {/* Asset balances */}
              <div className="space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-outline">ETH</span>
                  <span className="font-bold text-on-surface dark:text-white">{acc.balances.ETH} ETH</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-outline">USDC</span>
                  <span className="font-bold text-on-surface dark:text-white">${acc.balances.USDC.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-outline">USDT</span>
                  <span className="font-bold text-on-surface dark:text-white">${acc.balances.USDT.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Valuation */}
            <div className="mt-6 pt-4 border-t border-border dark:border-white/10 flex justify-between items-center">
              <span className="text-[11px] text-outline font-semibold">Vault Valuation</span>
              <span className="text-sm font-bold text-primary dark:text-inverse-primary">
                ${(acc.balances.ETH * 2450.12 + acc.balances.USDC + acc.balances.USDT).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Token Transfer and Asset Allocation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Transfer Token Form */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Inter-Wallet Swap / Transfer</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Transfer governance or currency tokens between connected corporate wallets or to external networks.
            </p>

            <form onSubmit={handleTransfer} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* From Wallet */}
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5">Source Wallet</label>
                  <select
                    value={fromWallet}
                    onChange={(e) => setFromWallet(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white"
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.label}</option>
                    ))}
                  </select>
                </div>

                {/* To Wallet */}
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5">Destination Wallet</label>
                  <select
                    value={toWallet}
                    onChange={(e) => {
                      setToWallet(e.target.value);
                      setCustomToAddress('');
                    }}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white"
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.label}</option>
                    ))}
                    <option value="external">-- External Address --</option>
                  </select>
                </div>
              </div>

              {/* Custom address */}
              {toWallet === 'external' && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                  <label className="block text-xs font-semibold text-outline mb-1.5">External Target Address</label>
                  <input
                    type="text"
                    required
                    placeholder="0x..."
                    value={customToAddress}
                    onChange={(e) => setCustomToAddress(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none"
                  />
                </div>
              )}

              {/* Token and Amount */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5">Token Asset</label>
                  <select
                    value={asset}
                    onChange={(e) => setAsset(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white"
                  >
                    <option value="ETH">ETH</option>
                    <option value="USDC">USDC</option>
                    <option value="USDT">USDT</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-outline mb-1.5">
                    Amount <span className="opacity-60">(Max: {getAccount(fromWallet)?.balances[asset]} {asset})</span>
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* Feedback messages */}
              {txState.error && (
                <p className="text-error text-xs font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">error</span>
                  {txState.error}
                </p>
              )}

              {txState.success && (
                <p className="text-success text-xs font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check_circle</span>
                  Transfer completed successfully! Funds are now settled.
                </p>
              )}

              <button
                type="submit"
                disabled={txState.loading || accounts.length === 0}
                className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {txState.loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Broadcasting Transaction...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">send</span>
                    Execute Transfer
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Asset Distribution */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Portfolio Asset Breakdown</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Cumulative token assets across all corporate safe vaults.
            </p>

            <div className="space-y-6">
              {/* ETH */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-semibold text-on-surface dark:text-white">Ethereum (ETH)</span>
                  <span className="text-outline">
                    {accounts.reduce((sum, acc) => sum + acc.balances.ETH, 0).toFixed(2)} ETH
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-full dark:bg-white/10 overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: '45%' }}></div>
                </div>
              </div>

              {/* USDC */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-semibold text-on-surface dark:text-white">USD Coin (USDC)</span>
                  <span className="text-outline">
                    ${accounts.reduce((sum, acc) => sum + acc.balances.USDC, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-full dark:bg-white/10 overflow-hidden">
                  <div className="h-full bg-deep-teal" style={{ width: '38%' }}></div>
                </div>
              </div>

              {/* USDT */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-semibold text-on-surface dark:text-white">Tether (USDT)</span>
                  <span className="text-outline">
                    ${accounts.reduce((sum, acc) => sum + acc.balances.USDT, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-full dark:bg-white/10 overflow-hidden">
                  <div className="h-full bg-premium-gold" style={{ width: '17%' }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 p-4 bg-surface-bright dark:bg-white/5 rounded-xl border border-border/50 dark:border-white/5 flex justify-between items-center">
            <span className="text-xs font-semibold text-on-surface-variant dark:text-inverse-on-surface/75">Total Managed Funds</span>
            <span className="text-base font-extrabold text-success">
              ${(
                accounts.reduce((sum, acc) => sum + acc.balances.ETH, 0) * 2450.12 +
                accounts.reduce((sum, acc) => sum + acc.balances.USDC, 0) +
                accounts.reduce((sum, acc) => sum + acc.balances.USDT, 0)
              ).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
