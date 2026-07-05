import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MetricCard from './components/MetricCard';
import AcquisitionChart from './components/AcquisitionChart';
import SystemHealth from './components/SystemHealth';
import ActivityHeatmap from './components/ActivityHeatmap';
import MarketSection from './components/MarketSection';
import InfrastructureLogs from './components/InfrastructureLogs';
import NewTransactionModal from './components/NewTransactionModal';

// Subpages
import DashboardView from './components/DashboardView';
import SecurityCenter from './components/SecurityCenter';
import WalletManagement from './components/WalletManagement';
import TransactionCenter from './components/TransactionCenter';
import SmartContractsHub from './components/SmartContractsHub';

// Auth Page
import AuthPage from './components/AuthPage';
import ProfileView from './components/ProfileView';

// API services
import { getMetrics, getLogs, getLedger, createLog } from './api';

export default function App() {
  const [activeTab, setActiveTab] = useState('analytics');
  const [searchQuery, setSearchQuery] = useState('');
  const [walletAddress, setWalletAddress] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Auth Session State
  const [user, setUser] = useState(null);

  // Shared States (Loaded from Backend)
  const [logs, setLogs] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [metrics, setMetrics] = useState({ total_users: 1284592, active_wallets: 42910, sponsored_gas: 1492021.0 });

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  };

  // Connect Wallet Simulation
  const connectWallet = () => {
    setWalletAddress('0x71C4B4E5E13145c2B2a4e40FdF4C5C392b95Fd32');
  };

  const disconnectWallet = () => {
    setWalletAddress(null);
  };

  // Submit New Infrastructure Operation Call
  const handleNewTransaction = async (tx) => {
    try {
      await createLog(tx);
      // Refresh logs
      const [latestLogs, latestLedger] = await Promise.all([getLogs(), getLedger()]);
      setLogs(latestLogs);
      setLedger(latestLedger);
    } catch (err) {
      console.error("Error creating new log:", err);
    }
  };

  // Handle transfers generated in Wallet Management view
  const handleNewTransfer = async () => {
    try {
      const [latestLogs, latestLedger, latestMetrics] = await Promise.all([
        getLogs(), 
        getLedger(),
        getMetrics()
      ]);
      setLogs(latestLogs);
      setLedger(latestLedger);
      setMetrics(latestMetrics);
    } catch (err) {
      console.error("Error refreshing data after transfer:", err);
    }
  };

  // Load session from local storage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('nexus_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('nexus_user');
      }
    }
  }, []);

  // Fetch initial data if logged in
  useEffect(() => {
    if (!user) return;
    const loadInitialData = async () => {
      try {
        const [initMetrics, initLogs, initLedger] = await Promise.all([
          getMetrics(),
          getLogs(),
          getLedger()
        ]);
        setMetrics(initMetrics);
        setLogs(initLogs);
        setLedger(initLedger);
      } catch (err) {
        console.error("Failed to load initial backend telemetry:", err);
      }
    };
    loadInitialData();
  }, [user]);

  // Poll state from FastAPI backend if logged in
  useEffect(() => {
    if (!user) return;
    const pollInterval = setInterval(async () => {
      try {
        const [freshMetrics, freshLogs, freshLedger] = await Promise.all([
          getMetrics(),
          getLogs(),
          getLedger()
        ]);
        setMetrics(freshMetrics);
        setLogs(freshLogs);
        setLedger(freshLedger);
      } catch (err) {
        console.warn("Backend synchronization connection lost. Retrying...", err);
      }
    }, 4000);

    return () => clearInterval(pollInterval);
  }, [user]);

  // Logout action
  const handleLogout = () => {
    localStorage.removeItem('nexus_user');
    setUser(null);
  };

  // Render Login Wall if user session not resolved
  if (!user) {
    return <AuthPage onLoginSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-background text-on-surface transition-colors duration-300 dark:bg-inverse-surface dark:text-white">
      {/* Side Navigation Shell */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onNewTransaction={() => setIsModalOpen(true)} 
      />

      {/* Top App Bar */}
      <Header 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        walletAddress={walletAddress}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        onLogout={handleLogout}
        userProfile={user}
        onProfileClick={() => setActiveTab('profile')}
      />

      {/* Main Content Layout */}
      <main className="ml-[280px] pt-24 px-gutter pb-12 max-w-[1440px]">
        
        {/* Core Dashboard View */}
        {activeTab === 'dashboard' && <DashboardView logs={logs} setLogs={setLogs} />}

        {activeTab === 'analytics' && (
          <>
            {/* Welcome Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
              <div>
                <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Admin Analytics</h2>
                <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75 font-medium">
                  Welcome back, <span className="text-primary dark:text-inverse-primary font-bold">{user.name}</span>. Telemetry index operational.
                </p>
              </div>
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-lg text-label-md text-on-surface-variant hover:bg-surface-container-low dark:bg-white/5 dark:border-white/10 dark:text-white">
                  <span className="material-symbols-outlined text-[20px]">calendar_today</span>
                  Last 30 Days
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-lg text-label-md text-on-surface-variant hover:bg-surface-container-low dark:bg-white/5 dark:border-white/10 dark:text-white">
                  <span className="material-symbols-outlined text-[20px]">download</span>
                  Export CSV
                </button>
              </div>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <MetricCard 
                icon="groups" 
                title="Total Managed Users" 
                value={metrics.total_users} 
                trend="+12.4%" 
                trendDirection="up" 
                progressColor="primary" 
                progressWidth={75} 
              />
              <MetricCard 
                icon="account_balance_wallet" 
                title="Active 24h Wallets" 
                value={metrics.active_wallets} 
                trend="+8.2%" 
                trendDirection="up" 
                progressColor="deep-teal" 
                progressWidth={60} 
              />
              <MetricCard 
                icon="local_gas_station" 
                title="Total Sponsored Gas" 
                value={metrics.sponsored_gas} 
                trend="-2.1%" 
                trendDirection="down" 
                progressColor="premium-gold" 
                progressWidth={85} 
                isCurrency={true}
              />
            </div>

            {/* Bento Grid */}
            <div className="grid grid-cols-12 gap-6">
              <AcquisitionChart totalUsers={metrics.total_users} />
              <SystemHealth />
              <ActivityHeatmap />
              <MarketSection />
              <InfrastructureLogs logs={logs} setLogs={setLogs} searchQuery={searchQuery} />
            </div>
          </>
        )}

        {/* Security Center Subpage */}
        {activeTab === 'security' && <SecurityCenter />}

        {/* Wallet Management Subpage */}
        {activeTab === 'wallets' && <WalletManagement onTransactionGenerated={handleNewTransfer} />}

        {/* Transaction Center Subpage */}
        {activeTab === 'transactions' && <TransactionCenter ledger={ledger} searchQuery={searchQuery} />}

        {/* Smart Contracts Hub Subpage */}
        {activeTab === 'contracts' && <SmartContractsHub />}

        {/* Profile Subpage */}
        {activeTab === 'profile' && <ProfileView user={user} setUser={setUser} />}

        {/* Placeholder screens for other tabs */}
        {activeTab === 'apps' && (
          <div className="min-h-[60vh] flex flex-col justify-center items-center text-center p-12 bg-surface border border-border rounded-2xl dark:bg-inverse-surface dark:border-white/10 animate-in fade-in duration-300">
            <span className="material-symbols-outlined text-[72px] text-primary dark:text-inverse-primary mb-4 animate-bounce">
              construction
            </span>
            <h2 className="font-headline-xl text-headline-xl mb-2 text-on-surface dark:text-white">
              Connected Apps
            </h2>
            <p className="text-body-lg text-on-surface-variant max-w-md dark:text-inverse-on-surface/75">
              This module is under construction as part of the Nexus Enterprise Web3 suite. Check out the <span className="text-primary font-bold cursor-pointer dark:text-inverse-primary hover:underline" onClick={() => setActiveTab('analytics')}>Admin Analytics</span> tab.
            </p>
          </div>
        )}
      </main>

      {/* Form modal */}
      <NewTransactionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleNewTransaction} 
      />
    </div>
  );
}
