import React, { useState, useEffect } from 'react';
import { getWallets, provisionWallet, transferAssets } from '../api';

export default function WalletManagement({ onTransactionGenerated }) {
  const [accounts, setAccounts] = useState([]);
  const [marketAssets, setMarketAssets] = useState([]);
  
  // Transfer Form State
  const [fromWallet, setFromWallet] = useState('treasury');
  const [toWallet, setToWallet] = useState('gas');
  const [customToAddress, setCustomToAddress] = useState('');
  const [asset, setAsset] = useState('ETH');
  const [amount, setAmount] = useState('');
  const [txState, setTxState] = useState({ loading: false, success: false, error: '' });
  
  // Buy Form State
  const [buyWallet, setBuyWallet] = useState('treasury');
  const [buyCoin, setBuyCoin] = useState('SOL');
  const [buyPaymentAsset, setBuyPaymentAsset] = useState('USDC');
  const [buyAmount, setBuyAmount] = useState('');
  const [buyState, setBuyState] = useState({ loading: false, success: false, error: '' });
  const [boughtQty, setBoughtQty] = useState(0);

  // Safe Wallet Form State
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [newWalletLabel, setNewWalletLabel] = useState('');
  const [newWalletEth, setNewWalletEth] = useState('');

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

  const fetchMarketAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      const data = await res.json();
      setMarketAssets(data);
    } catch (err) {
      console.error("Error loading market assets:", err);
    }
  };

  useEffect(() => {
    fetchWalletsData();
    fetchMarketAssets();
    const interval = setInterval(() => {
      fetchWalletsData();
      fetchMarketAssets();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const getAssetPrice = (symbol) => {
    if (symbol === 'USDC' || symbol === 'USDT') return 1.0;
    const match = marketAssets.find(a => a.symbol === symbol || a.id === symbol);
    return match ? match.price : 0;
  };

  const calculateValuation = (balances) => {
    let total = 0;
    Object.entries(balances).forEach(([symbol, val]) => {
      total += val * getAssetPrice(symbol);
    });
    return total;
  };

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

    if ((source.balances[asset] || 0) < transferAmount) {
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

  // Handle Cryptocoin Purchase
  const handleBuyCrypto = async (e) => {
    e.preventDefault();
    setBuyState({ loading: false, success: false, error: '' });

    const spendAmount = parseFloat(buyAmount);
    if (isNaN(spendAmount) || spendAmount <= 0) {
      setBuyState({ loading: false, success: false, error: 'Please enter a valid amount to spend.' });
      return;
    }

    const source = getAccount(buyWallet);
    if (!source) {
      setBuyState({ loading: false, success: false, error: 'Select a valid wallet.' });
      return;
    }

    const paymentBal = source.balances[buyPaymentAsset] || 0;
    if (paymentBal < spendAmount) {
      setBuyState({ loading: false, success: false, error: `Insufficient ${buyPaymentAsset} balance ($${paymentBal.toLocaleString()}).` });
      return;
    }

    setBuyState({ loading: true, success: false, error: '' });

    try {
      const res = await fetch('/api/wallets/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet_id: buyWallet,
          coin_id: buyCoin,
          payment_asset: buyPaymentAsset,
          usd_amount: spendAmount
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Purchase order rejected');
      }

      onTransactionGenerated();
      setBuyState({ loading: false, success: true, error: '' });
      setBoughtQty(data.crypto_bought);
      setBuyAmount('');
      fetchWalletsData();

      setTimeout(() => {
        setBuyState(prev => ({ ...prev, success: false }));
      }, 5000);

    } catch (err) {
      setBuyState({ loading: false, success: false, error: err.message || 'Purchase failed.' });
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
      
      onTransactionGenerated();
      fetchWalletsData();
    } catch (err) {
      console.error("Provision failed:", err);
    }
  };

  const getPortfolioTotals = () => {
    const totals = {};
    accounts.forEach(acc => {
      Object.entries(acc.balances).forEach(([symbol, val]) => {
        totals[symbol] = (totals[symbol] || 0) + val;
      });
    });
    return totals;
  };

  const totals = getPortfolioTotals();
  const totalValuation = Object.entries(totals).reduce((sum, [symbol, bal]) => sum + bal * getAssetPrice(symbol), 0);

  // Estimation helper
  const selectedCoinPrice = getAssetPrice(buyCoin);
  const estimatedCrypto = (parseFloat(buyAmount) && selectedCoinPrice > 0)
    ? (parseFloat(buyAmount) / selectedCoinPrice).toFixed(selectedCoinPrice < 0.01 ? 8 : 4)
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Wallet Management</h2>
          <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
            Manage institutional smart wallets, execute token purchases, and provision new vaults.
          </p>
        </div>
        <button
          onClick={() => setShowAddWallet(!showAddWallet)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-label-md font-semibold hover:opacity-90 active:scale-[0.98] transition-all dark:bg-surface-tint border-none cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">add_card</span>
          Provision Safe Vault
        </button>
      </div>

      {/* Account Creation Modal Inline */}
      {showAddWallet && (
        <div className="p-gutter bg-surface border border-border rounded-xl dark:bg-inverse-surface dark:border-white/10 animate-in slide-in-from-top-4 duration-300 shadow-md">
          <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-4">Provision Safe Account</h4>
          <form onSubmit={handleCreateWallet} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Vault Label</label>
              <input
                type="text"
                placeholder="e.g. Developer Reserve"
                value={newWalletLabel}
                onChange={(e) => setNewWalletLabel(e.target.value)}
                required
                className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-surface dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Initial ETH Funding</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={newWalletEth}
                onChange={(e) => setNewWalletEth(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-surface dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-primary text-white text-xs font-bold rounded-lg hover:opacity-90 transition-all border-none cursor-pointer"
              >
                Provision Account
              </button>
              <button
                type="button"
                onClick={() => setShowAddWallet(false)}
                className="px-4 py-2.5 border border-border rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low transition-all dark:border-white/10 cursor-pointer bg-transparent"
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
          <div key={acc.id} className="bg-surface border border-border p-6 rounded-xl dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between hover:border-primary/45 transition-all shadow-sm">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="font-semibold text-label-md text-on-surface dark:text-white">{acc.label}</span>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-mono dark:bg-inverse-primary/20 dark:text-inverse-primary uppercase tracking-wider font-bold">
                  {acc.id === 'treasury' ? 'Vault' : 'Paymaster'}
                </span>
              </div>
              <p className="text-[10px] font-mono bg-surface-container-low px-2 py-1 rounded text-on-surface-variant select-all truncate dark:bg-black/20 dark:text-inverse-on-surface/50 mb-4" title={acc.address}>
                {acc.address.slice(0, 12)}...{acc.address.slice(-10)}
              </p>

              {/* Dynamic Asset balances */}
              <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                {Object.entries(acc.balances).map(([assetKey, val]) => {
                  if (val === 0 && assetKey !== 'ETH' && assetKey !== 'USDC') return null;
                  const isStable = assetKey === 'USDC' || assetKey === 'USDT';
                  return (
                    <div key={assetKey} className="flex justify-between items-center text-xs border-b border-border/20 dark:border-white/5 pb-1">
                      <span className="text-outline font-semibold">{assetKey}</span>
                      <span className="font-bold text-on-surface dark:text-white">
                        {isStable 
                          ? `$${val.toLocaleString(undefined, { minimumFractionDigits: 2 })}` 
                          : `${val.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${assetKey}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Valuation */}
            <div className="mt-6 pt-4 border-t border-border dark:border-white/10 flex justify-between items-center">
              <span className="text-[11px] text-outline font-semibold">Vault Valuation</span>
              <span className="text-sm font-bold text-primary dark:text-inverse-primary">
                ${calculateValuation(acc.balances).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Token Transfer and Asset Allocation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Forms */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* Transfer Token Form */}
          <div className="bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 shadow-sm">
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Inter-Wallet Transfer</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Transfer governance or currency tokens between connected corporate wallets or to external networks.
            </p>

            <form onSubmit={handleTransfer} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* From Wallet */}
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Source Wallet</label>
                  <select
                    value={fromWallet}
                    onChange={(e) => setFromWallet(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.label}</option>
                    ))}
                  </select>
                </div>

                {/* To Wallet */}
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Destination Wallet</label>
                  <select
                    value={toWallet}
                    onChange={(e) => {
                      setToWallet(e.target.value);
                      setCustomToAddress('');
                    }}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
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
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">External Target Address</label>
                  <input
                    type="text"
                    required
                    placeholder="0x..."
                    value={customToAddress}
                    onChange={(e) => setCustomToAddress(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  />
                </div>
              )}

              {/* Token and Amount */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Token Asset</label>
                  <select
                    value={asset}
                    onChange={(e) => setAsset(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  >
                    {getAccount(fromWallet) && Object.keys(getAccount(fromWallet).balances).map(sym => (
                      <option key={sym} value={sym}>{sym}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">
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
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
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
                  Transfer completed successfully!
                </p>
              )}

              <button
                type="submit"
                disabled={txState.loading || accounts.length === 0}
                className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 border-none cursor-pointer dark:bg-surface-tint"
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

          {/* Buy Cryptocoin Form */}
          <div className="bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 shadow-sm animate-in fade-in duration-300">
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Buy Cryptocoins (Treasury Swap)</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Acquire cryptocurrencies instantly at live exchange rates using vault USDC/USDT holdings.
            </p>

            <form onSubmit={handleBuyCrypto} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Source Wallet to spend from */}
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Source Wallet</label>
                  <select
                    value={buyWallet}
                    onChange={(e) => setBuyWallet(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.label}</option>
                    ))}
                  </select>
                </div>

                {/* Coin to Buy */}
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Asset to Buy</label>
                  <select
                    value={buyCoin}
                    onChange={(e) => setBuyCoin(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  >
                    {marketAssets.map(assetObj => (
                      <option key={assetObj.id} value={assetObj.symbol}>
                        {assetObj.symbol} - {assetObj.name} (${assetObj.price.toLocaleString(undefined, { maximumSignificantDigits: 6 })})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Token & USD Amount */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">Spend Asset</label>
                  <select
                    value={buyPaymentAsset}
                    onChange={(e) => setBuyPaymentAsset(e.target.value)}
                    className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  >
                    <option value="USDC">USDC</option>
                    <option value="USDT">USDT</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-outline mb-1.5 uppercase tracking-wider">
                    Spend Amount (USD) <span className="opacity-60">(Max: ${(getAccount(buyWallet)?.balances[buyPaymentAsset] || 0).toLocaleString()})</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={buyAmount}
                    onChange={(e) => setBuyAmount(e.target.value)}
                    required
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-border bg-background dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Real-time Order Estimate Box */}
              {parseFloat(buyAmount) > 0 && selectedCoinPrice > 0 && (
                <div className="p-3 bg-surface-container/50 border border-border/50 dark:bg-white/5 dark:border-white/5 rounded-xl space-y-1 text-xs animate-in slide-in-from-top-2 duration-150">
                  <div className="flex justify-between items-center text-outline">
                    <span>Exchange Price ({buyCoin}/USD)</span>
                    <span className="font-mono text-on-surface dark:text-white">${selectedCoinPrice.toLocaleString(undefined, { maximumSignificantDigits: 6 })}</span>
                  </div>
                  <div className="flex justify-between items-center text-outline">
                    <span>Est. Trading Fee (0.1%)</span>
                    <span className="font-mono text-on-surface dark:text-white">${(parseFloat(buyAmount) * 0.001).toFixed(2)} {buyPaymentAsset}</span>
                  </div>
                  <div className="flex justify-between items-center text-on-surface dark:text-white font-bold text-xs pt-1 border-t border-border/30 dark:border-white/5">
                    <span>Estimated Allocation</span>
                    <span className="text-primary dark:text-inverse-primary font-mono">{estimatedCrypto} {buyCoin}</span>
                  </div>
                </div>
              )}

              {/* Feedback messages */}
              {buyState.error && (
                <p className="text-error text-xs font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">error</span>
                  {buyState.error}
                </p>
              )}

              {buyState.success && (
                <p className="text-success text-xs font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check_circle</span>
                  Swapped successfully! Credited {boughtQty.toLocaleString(undefined, { maximumFractionDigits: 6 })} {buyCoin} to {getAccount(buyWallet)?.label}.
                </p>
              )}

              <button
                type="submit"
                disabled={buyState.loading || accounts.length === 0}
                className="w-full py-3 bg-secondary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 border-none cursor-pointer"
              >
                {buyState.loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Executing Buy Order...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">currency_exchange</span>
                    Execute Purchase Order
                  </>
                )}
              </button>
            </form>
          </div>

        </div>

        {/* Right Column: Breakdown */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between shadow-sm">
          <div>
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white mb-2">Portfolio Asset Breakdown</h4>
            <p className="text-label-sm text-on-surface-variant dark:text-inverse-on-surface/50 mb-6">
              Cumulative token assets across all corporate safe vaults.
            </p>

            {/* Dynamic portfolio breakdown list */}
            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {Object.entries(totals)
                .map(([symbol, bal]) => {
                  const usdVal = bal * getAssetPrice(symbol);
                  const share = totalValuation > 0 ? (usdVal / totalValuation) * 100 : 0;
                  return { symbol, bal, usdVal, share };
                })
                .filter(item => item.usdVal > 0.01)
                .sort((a, b) => b.usdVal - a.usdVal)
                .map((item) => (
                  <div key={item.symbol} className="animate-in fade-in duration-300">
                    <div className="flex justify-between items-center text-xs mb-1.5">
                      <span className="font-semibold text-on-surface dark:text-white">
                        {item.symbol === 'ETH' ? 'Ethereum (ETH)' : 
                         item.symbol === 'USDC' ? 'USD Coin (USDC)' : 
                         item.symbol === 'USDT' ? 'Tether (USDT)' : 
                         item.symbol === 'BTC' ? 'Bitcoin (BTC)' : 
                         item.symbol === 'SOL' ? 'Solana (SOL)' : 
                         item.symbol === 'MATIC' ? 'Polygon (MATIC)' : 
                         item.symbol === 'AVAX' ? 'Avalanche (AVAX)' : `${item.symbol}`}
                      </span>
                      <span className="text-outline font-medium">
                        {item.symbol === 'USDC' || item.symbol === 'USDT' 
                          ? `$${item.bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` 
                          : `${item.bal.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${item.symbol}`}
                        <span className="text-[10px] ml-2 text-primary font-bold dark:text-inverse-primary">({item.share.toFixed(1)}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-surface-container rounded-full dark:bg-white/10 overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          item.symbol === 'ETH' ? 'bg-primary' : 
                          item.symbol === 'USDC' ? 'bg-[#27a17c]' : 
                          item.symbol === 'USDT' ? 'bg-[#50af95]' : 
                          item.symbol === 'BTC' ? 'bg-[#f7931a]' : 
                          item.symbol === 'SOL' ? 'bg-[#a344ff]' : 
                          item.symbol === 'MATIC' ? 'bg-[#8247e5]' : 
                          item.symbol === 'AVAX' ? 'bg-[#e84142]' : 'bg-secondary'
                        }`} 
                        style={{ width: `${item.share}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="mt-8 p-4 bg-surface-bright dark:bg-white/5 rounded-xl border border-border/50 dark:border-white/5 flex justify-between items-center">
            <span className="text-xs font-semibold text-on-surface-variant dark:text-inverse-on-surface/75">Total Managed Funds</span>
            <span className="text-base font-extrabold text-success">
              ${totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
