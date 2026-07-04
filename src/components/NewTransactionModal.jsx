import React, { useState } from 'react';

export default function NewTransactionModal({ isOpen, onClose, onSubmit }) {
  const [method, setMethod] = useState('eth_sendUserOperation');
  const [application, setApplication] = useState('FintechX App');
  const [payload, setPayload] = useState('');
  const [gasSponsored, setGasSponsored] = useState('0.05');
  const [status, setStatus] = useState('Pending');
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!payload.trim()) {
      newErrors.payload = 'Payload description or Gas fee is required';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Submit transaction
    onSubmit({
      method,
      application,
      payload: `${payload} (Gas Sponsor: ${gasSponsored} ETH)`,
      status,
    });

    // Reset and close
    setPayload('');
    setGasSponsored('0.05');
    setMethod('eth_sendUserOperation');
    setApplication('FintechX App');
    setStatus('Pending');
    setErrors({});
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm flex justify-center items-center z-50 p-4 transition-all duration-300">
      <div className="bg-surface border border-border w-full max-w-lg rounded-2xl shadow-2xl p-6 dark:bg-inverse-surface dark:border-white/10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Title */}
        <div className="flex justify-between items-center mb-6 pb-3 border-b border-border dark:border-white/10">
          <h3 className="font-headline-md text-headline-md text-on-surface dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary dark:text-inverse-primary">post_add</span>
            New Infrastructure Call
          </h3>
          <button 
            onClick={onClose} 
            className="text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Method Select */}
          <div>
            <label className="block text-label-sm font-semibold text-on-surface-variant dark:text-inverse-on-surface/75 mb-1.5">
              JSON-RPC Method
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full rounded-xl border border-border p-3 text-label-md bg-background focus:ring-1 focus:ring-primary outline-none dark:bg-black/20 dark:border-white/10 dark:text-white"
            >
              <option value="eth_sendUserOperation">eth_sendUserOperation</option>
              <option value="eth_estimateUserOperationGas">eth_estimateUserOperationGas</option>
              <option value="eth_getUserOperationReceipt">eth_getUserOperationReceipt</option>
              <option value="eth_chainId">eth_chainId</option>
            </select>
          </div>

          {/* Application Select */}
          <div>
            <label className="block text-label-sm font-semibold text-on-surface-variant dark:text-inverse-on-surface/75 mb-1.5">
              Source Application Client
            </label>
            <select
              value={application}
              onChange={(e) => setApplication(e.target.value)}
              className="w-full rounded-xl border border-border p-3 text-label-md bg-background focus:ring-1 focus:ring-primary outline-none dark:bg-black/20 dark:border-white/10 dark:text-white"
            >
              <option value="FintechX App">FintechX App</option>
              <option value="Nexus Wallet SDK">Nexus Wallet SDK</option>
              <option value="Yield Protocol Admin">Yield Protocol Admin</option>
              <option value="Decentralized Swap Dapp">Decentralized Swap Dapp</option>
            </select>
          </div>

          {/* Payload Details */}
          <div>
            <label className="block text-label-sm font-semibold text-on-surface-variant dark:text-inverse-on-surface/75 mb-1.5">
              Transaction Details / Data payload
            </label>
            <input
              type="text"
              placeholder="e.g., Send 10 USDC / Mint NFT"
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className={`w-full rounded-xl border p-3 text-label-md bg-background focus:ring-1 focus:ring-primary outline-none dark:bg-black/20 dark:border-white/10 dark:text-white ${
                errors.payload ? 'border-error' : 'border-border'
              }`}
            />
            {errors.payload && (
              <p className="text-error text-xs mt-1.5 flex items-center gap-1 font-medium">
                <span className="material-symbols-outlined text-[14px]">error</span>
                {errors.payload}
              </p>
            )}
          </div>

          {/* Gas fee and Initial Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-label-sm font-semibold text-on-surface-variant dark:text-inverse-on-surface/75 mb-1.5">
                Sponsored Gas (ETH)
              </label>
              <input
                type="number"
                step="0.001"
                min="0"
                value={gasSponsored}
                onChange={(e) => setGasSponsored(e.target.value)}
                className="w-full rounded-xl border border-border p-3 text-label-md bg-background focus:ring-1 focus:ring-primary outline-none dark:bg-black/20 dark:border-white/10 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface-variant dark:text-inverse-on-surface/75 mb-1.5">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-border p-3 text-label-md bg-background focus:ring-1 focus:ring-primary outline-none dark:bg-black/20 dark:border-white/10 dark:text-white"
              >
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t border-border dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-border rounded-xl text-label-md text-on-surface-variant hover:bg-surface-container-low transition-colors dark:border-white/10 dark:text-inverse-on-surface/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-primary text-white font-label-md rounded-xl hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/20"
            >
              Submit Call
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
