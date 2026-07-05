import React, { useState, useEffect } from 'react';
import { getAssets } from '../api';

export default function MarketSection() {
  const [assets, setAssets] = useState([]);
  const [assetSearch, setAssetSearch] = useState('');
  const [sortField, setSortField] = useState('price');
  const [sortOrder, setSortOrder] = useState('desc');
  const [priceFlash, setPriceFlash] = useState({});

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const freshAssets = await getAssets();
        
        // Compute price flash directions by comparing values safely within functional update
        setAssets(prevAssets => {
          setPriceFlash(prev => {
            const flashes = {};
            freshAssets.forEach(newAsset => {
              const oldAsset = prevAssets.find(a => a.id === newAsset.id);
              if (oldAsset && oldAsset.price !== newAsset.price) {
                flashes[newAsset.id] = newAsset.price > oldAsset.price ? 'up' : 'down';
              }
            });
            return flashes;
          });
          return freshAssets;
        });

        // Reset flashes after 1 second
        const timeout = setTimeout(() => {
          setPriceFlash({});
        }, 1000);
        
        return () => clearTimeout(timeout);

      } catch (err) {
        console.error("Error fetching market assets:", err);
      }
    };

    fetchAssets();
    // Poll every 3 seconds
    const interval = setInterval(fetchAssets, 3000);
    return () => clearInterval(interval);
  }, []);

  // Handle Sort
  const handleSort = (field) => {
    const isAsc = sortField === field && sortOrder === 'asc';
    setSortOrder(isAsc ? 'desc' : 'asc');
    setSortField(field);
  };

  const sortedAssets = [...assets]
    .filter(a => 
      a.name.toLowerCase().includes(assetSearch.toLowerCase()) || 
      a.symbol.toLowerCase().includes(assetSearch.toLowerCase())
    )
    .sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      if (typeof valA === 'string') {
        return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortOrder === 'asc' ? valA - valB : valB - valA;
    });

  // Sentiment bar configurations
  const sentimentHeights = ['h-[40%]', 'h-[60%]', 'h-[55%]', 'h-[80%]', 'h-[95%]', 'h-[70%]', 'h-[100%]'];

  return (
    <div className="col-span-12 grid grid-cols-12 gap-6 mt-8">
      
      {/* Market Sentiment */}
      <div className="col-span-12 lg:col-span-4 bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center mb-6">
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">Market Sentiment</h4>
            <span className="flex items-center gap-1 px-2.5 py-1 bg-success/10 text-success rounded-lg text-label-sm font-bold uppercase tracking-wider dark:bg-success/20">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> Bullish
            </span>
          </div>
          <div className="h-32 flex items-end gap-2 mb-6">
            {sentimentHeights.map((h, i) => (
              <div 
                key={i} 
                className={`flex-1 bg-primary/20 hover:bg-primary transition-all duration-300 rounded-t cursor-pointer dark:bg-inverse-primary/20 dark:hover:bg-inverse-primary ${h} ${
                  i === 6 ? 'bg-primary dark:bg-inverse-primary' : ''
                }`}
                title={`Period ${i + 1}`}
              ></div>
            ))}
          </div>
        </div>
        <p className="text-label-md text-on-surface-variant dark:text-inverse-on-surface/75">
          Overall market performance is up 4.2% in the last 24h, driven by institutional accumulation in Layer-2 networks.
        </p>
      </div>

      {/* Top Assets */}
      <div className="col-span-12 lg:col-span-5 bg-surface border border-border rounded-xl overflow-hidden dark:bg-inverse-surface dark:border-white/10 flex flex-col justify-between">
        <div>
          <div className="p-4 border-b border-border dark:border-white/10 flex justify-between items-center bg-surface-bright dark:bg-white/5">
            <h4 className="font-headline-md text-headline-md text-on-surface dark:text-white">Top Assets</h4>
            <input 
              type="text"
              placeholder="Filter assets..."
              value={assetSearch}
              onChange={(e) => setAssetSearch(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-surface dark:bg-black/20 dark:border-white/10 dark:text-white outline-none focus:border-primary"
            />
          </div>
          <div className="max-h-[420px] overflow-y-auto pr-0.5">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low dark:bg-inverse-surface sticky top-0 z-10 shadow-sm">
                <tr>
                  <th 
                    onClick={() => handleSort('symbol')}
                    className="px-4 py-2.5 text-label-sm text-outline uppercase cursor-pointer hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white"
                  >
                    Asset {sortField === 'symbol' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th 
                    onClick={() => handleSort('price')}
                    className="px-4 py-2.5 text-label-sm text-outline uppercase cursor-pointer hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white"
                  >
                    Price {sortField === 'price' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th 
                    onClick={() => handleSort('change24h')}
                    className="px-4 py-2.5 text-label-sm text-outline uppercase cursor-pointer hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white"
                  >
                    24h {sortField === 'change24h' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="px-4 py-2.5 text-label-sm text-outline uppercase dark:text-inverse-on-surface/50">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-white/10">
                {sortedAssets.map((asset) => {
                  const flash = priceFlash[asset.id];
                  return (
                    <tr key={asset.id} className="hover:bg-surface-container-lowest dark:hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-semibold text-on-surface dark:text-white">
                        {asset.symbol}
                        <span className="text-[10px] block font-normal text-on-surface-variant dark:text-inverse-on-surface/40">{asset.name}</span>
                      </td>
                      <td className={`px-4 py-3 text-label-md transition-all duration-300 font-medium ${
                        flash === 'up' ? 'text-success scale-105' : flash === 'down' ? 'text-danger scale-105' : 'text-on-surface dark:text-white'
                      }`}>
                        ${asset.price ? (
                          asset.price < 0.01 
                            ? asset.price.toFixed(8) 
                            : (asset.price < 5 
                              ? asset.price.toFixed(4) 
                              : asset.price.toLocaleString(undefined, { minimumFractionDigits: 2 })
                            )
                        ) : '0.00'}
                      </td>
                      <td className={`px-4 py-3 text-label-sm font-semibold ${
                        asset.change24h >= 0 ? 'text-success' : 'text-danger'
                      }`}>
                        {asset.change24h >= 0 ? `+${asset.change24h}%` : `${asset.change24h}%`}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          asset.recommendation.includes('Buy')
                            ? 'bg-primary/10 text-primary dark:bg-inverse-primary/20 dark:text-inverse-primary'
                            : asset.recommendation === 'Hold'
                            ? 'bg-surface-container text-on-surface-variant dark:bg-white/10 dark:text-white/75'
                            : 'bg-error/10 text-error'
                        }`}>
                          {asset.recommendation}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Market Analysis Summary */}
      <div className="col-span-12 lg:col-span-3 bg-deep-teal text-white rounded-xl p-gutter flex flex-col justify-between shadow-lg shadow-deep-teal/10 dark:bg-primary-container dark:text-on-primary-container dark:shadow-none">
        <div>
          <h4 className="font-headline-md text-headline-md mb-4 font-bold text-white">Market Analysis</h4>
          <p className="text-label-md opacity-90 leading-relaxed text-white">
            The current market run is characterized by a significant shift in institutional flow towards Layer 2 scaling solutions and liquid staking protocols.
          </p>
        </div>
        <div className="mt-6 pt-4 border-t border-white/10">
          <p className="text-label-sm opacity-70">Impact Score</p>
          <p className="text-headline-lg font-bold text-white">High</p>
        </div>
      </div>
      
    </div>
  );
}
