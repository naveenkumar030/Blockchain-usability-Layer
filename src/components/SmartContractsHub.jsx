import React, { useState, useEffect, useRef } from 'react';
import { 
  getContractsCode, 
  getDeployedContracts, 
  compileContract, 
  deployContract, 
  interactContract 
} from '../api';

const contractFiles = [
  { name: 'NexusSmartAccount.sol', displayName: 'NexusSmartAccount', desc: 'ERC-4337 Smart Account with Social Recovery' },
  { name: 'GasPaymaster.sol', displayName: 'GasPaymaster', desc: 'ERC-4337 Paymaster sponsoring gasless transactions' },
  { name: 'NexusToken.sol', displayName: 'NexusToken', desc: 'ERC-20 Governance and Utility Asset' },
  { name: 'WalletFactory.sol', displayName: 'WalletFactory', desc: 'CREATE2 deterministic wallet deployment factory' }
];

const evmChains = [
  { id: 'ethereum', name: 'Ethereum Mainnet', chainId: 1, icon: 'filter_tilt_shift', color: 'text-indigo-500' },
  { id: 'arbitrum', name: 'Arbitrum One', chainId: 42161, icon: 'layers', color: 'text-blue-500' },
  { id: 'polygon', name: 'Polygon PoS', chainId: 137, icon: 'hexagon', color: 'text-purple-500' },
  { id: 'optimism', name: 'Optimism Mainnet', chainId: 10, icon: 'arrow_upward', color: 'text-red-500' },
  { id: 'base', name: 'Base Network', chainId: 8453, icon: 'circle', color: 'text-sky-500' }
];

export default function SmartContractsHub() {
  const [selectedFile, setSelectedFile] = useState(contractFiles[0]);
  const [contractCode, setContractCode] = useState('');
  const [loadingCode, setLoadingCode] = useState(false);

  // Compiler Settings
  const [compilerVersion, setCompilerVersion] = useState('0.8.20+commit.e5d7531d');
  const [optimizer, setOptimizer] = useState(true);
  const [runs, setRuns] = useState(200);
  const [evmVersion, setEvmVersion] = useState('shanghai');
  const [compiling, setCompiling] = useState(false);
  const [compiledArtifact, setCompiledArtifact] = useState(null);

  // Deployment Settings
  const [selectedChain, setSelectedChain] = useState(evmChains[1]); // Arbitrum default
  const [constructorArgs, setConstructorArgs] = useState(['', '']);
  const [deploying, setDeploying] = useState(false);
  const [showSignatureRequest, setShowSignatureRequest] = useState(false);
  const [signaturePayload, setSignaturePayload] = useState(null);

  // Deployed Contracts Registry
  const [deployedContracts, setDeployedContracts] = useState([]);
  const [activeTab, setActiveTab] = useState('editor'); // editor | deployed
  const [selectedDeployedContract, setSelectedDeployedContract] = useState(null);

  // Interactive console
  const [consoleMethod, setConsoleMethod] = useState('');
  const [consoleArgs, setConsoleArgs] = useState(['', '']);
  const [consoleResult, setConsoleResult] = useState(null);
  const [interacting, setInteracting] = useState(false);

  const consoleEndRef = useRef(null);

  // Fetch contract source code
  const fetchSourceCode = async (fileName) => {
    setLoadingCode(true);
    try {
      const data = await getContractsCode(fileName);
      setContractCode(data.code || '');
      setCompiledArtifact(null); // Clear compilation state on code change
    } catch (err) {
      console.error('Failed to load contract source code:', err);
      setContractCode('// Failed to load file from disk. Check backend logs.');
    } finally {
      setLoadingCode(false);
    }
  };

  // Fetch deployed contracts list
  const fetchDeployedList = async () => {
    try {
      const list = await getDeployedContracts();
      setDeployedContracts(list);
      if (list.length > 0 && !selectedDeployedContract) {
        setSelectedDeployedContract(list[0]);
      }
    } catch (err) {
      console.error('Failed to load deployed contracts registry:', err);
    }
  };

  useEffect(() => {
    fetchSourceCode(selectedFile.name);
  }, [selectedFile]);

  useEffect(() => {
    fetchDeployedList();
    const interval = setInterval(fetchDeployedList, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedDeployedContract) {
      // Pick first method as default
      const methods = getContractMethods(selectedDeployedContract.name);
      if (methods.length > 0) {
        setConsoleMethod(methods[0].name);
        setConsoleArgs(methods[0].inputs.map(() => ''));
      }
    }
  }, [selectedDeployedContract]);

  // Compile Handler
  const handleCompile = async () => {
    setCompiling(true);
    setCompiledArtifact(null);
    try {
      const result = await compileContract(selectedFile.name, {
        optimizer,
        runs,
        evm_version: evmVersion
      });
      setTimeout(() => {
        setCompiledArtifact(result);
        setCompiling(false);
      }, 1200); // Aesthetic delay
    } catch (err) {
      console.error('Compilation failed:', err);
      setCompiling(false);
      alert('Solidity Compilation Failed: ' + err.message);
    }
  };

  // Deploy Handler
  const handleDeploy = () => {
    if (!compiledArtifact) {
      alert('Please compile the smart contract first.');
      return;
    }
    
    // Prepare signature details
    setSignaturePayload({
      action: 'DEPLOY_CONTRACT',
      name: selectedFile.displayName,
      network: selectedChain.name,
      gasLimit: '1,280,000 gas',
      cost: '0.0384 ETH',
      args: getConstructorInputs(selectedFile.displayName).map((inp, i) => `${inp.name}: ${constructorArgs[i] || '""'}`)
    });
    setShowSignatureRequest(true);
  };

  const confirmDeploySignature = async () => {
    setShowSignatureRequest(false);
    setDeploying(true);
    try {
      const cleanArgs = getConstructorInputs(selectedFile.displayName).map((_, i) => constructorArgs[i] || '');
      await deployContract(selectedFile.displayName, selectedChain.name, cleanArgs);
      
      // Refresh state
      await fetchDeployedList();
      setActiveTab('deployed');
      
      // Select the newly deployed contract if possible
      const list = await getDeployedContracts();
      if (list.length > 0) {
        setSelectedDeployedContract(list[list.length - 1]);
      }
      
      setConstructorArgs(['', '']);
      alert(`Contract successfully deployed to ${selectedChain.name}!`);
    } catch (err) {
      console.error('Deployment failed:', err);
      alert('Deployment Reverted: ' + err.message);
    } finally {
      setDeploying(false);
    }
  };

  // Interact Console Caller
  const handleInteract = async (e) => {
    e.preventDefault();
    if (!selectedDeployedContract) return;

    setInteracting(true);
    setConsoleResult(null);

    try {
      const result = await interactContract(
        selectedDeployedContract.address,
        consoleMethod,
        consoleArgs.filter(arg => arg !== undefined)
      );
      
      setConsoleResult({
        success: true,
        txHash: result.txHash,
        message: result.message,
        timestamp: new Date().toLocaleTimeString()
      });
      
      // Refresh state
      fetchDeployedList();
    } catch (err) {
      setConsoleResult({
        success: false,
        message: err.message || 'Call execution reverted.',
        timestamp: new Date().toLocaleTimeString()
      });
    } finally {
      setInteracting(false);
      setTimeout(() => {
        consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  // Helper inputs mapping
  const getConstructorInputs = (name) => {
    switch (name) {
      case 'NexusSmartAccount':
        return [
          { name: '_entryPoint', placeholder: 'address (EntryPoint)' },
          { name: '_initialOwner', placeholder: 'address (Initial Owner)' }
        ];
      case 'GasPaymaster':
        return [
          { name: '_entryPoint', placeholder: 'address (EntryPoint)' },
          { name: '_owner', placeholder: 'address (Paymaster Owner)' }
        ];
      case 'NexusToken':
        return [
          { name: 'initialSupply', placeholder: 'uint256 (Initial Token Supply)' }
        ];
      case 'WalletFactory':
        return [
          { name: '_entryPoint', placeholder: 'address (EntryPoint)' }
        ];
      default:
        return [];
    }
  };

  const getContractMethods = (name) => {
    switch (name) {
      case 'GasPaymaster':
        return [
          { name: 'depositForSponsor', desc: 'Add gas sponsorship deposits (ETH)', inputs: [{ name: 'amount', placeholder: 'Amount in ETH (e.g. 5.0)' }] },
          { name: 'setSenderWhitelist', desc: 'Whitelist/blacklist account addresses for gasless execution', inputs: [{ name: 'sender', placeholder: 'address (Smart Wallet)' }, { name: 'status', placeholder: 'bool (true/false)' }] },
          { name: 'sponsorBalances', desc: 'Check paymaster deposits for owner address', inputs: [{ name: 'owner', placeholder: 'address (Owner)' }] }
        ];
      case 'NexusSmartAccount':
        return [
          { name: 'initiateRecovery', desc: 'Initiate Social Recovery to set a new wallet owner', inputs: [{ name: 'proposedNewOwner', placeholder: 'address (Proposed New Owner)' }] },
          { name: 'addGuardian', desc: 'Whitelist a new social recovery guardian', inputs: [{ name: 'guardian', placeholder: 'address (New Guardian)' }] },
          { name: 'setRecoveryThreshold', desc: 'Set minimum guardian votes to finalize recovery', inputs: [{ name: 'threshold', placeholder: 'uint256 (Guardians threshold)' }] }
        ];
      case 'NexusToken':
        return [
          { name: 'mint', desc: 'Mint NEXUS governance assets to target account', inputs: [{ name: 'to', placeholder: 'address (Recipient)' }, { name: 'amount', placeholder: 'uint256 (Amount)' }] },
          { name: 'transfer', desc: 'Transfer NEXUS governance assets', inputs: [{ name: 'to', placeholder: 'address (Recipient)' }, { name: 'value', placeholder: 'uint256 (Tokens amount)' }] },
          { name: 'balanceOf', desc: 'Check token balance of address', inputs: [{ name: 'account', placeholder: 'address' }] }
        ];
      case 'WalletFactory':
        return [
          { name: 'createAccount', desc: 'CREATE2 deterministic account abstraction wallet deployment', inputs: [{ name: 'owner', placeholder: 'address (Wallet Owner)' }, { name: 'salt', placeholder: 'uint256 (Deterministic deployment salt)' }] },
          { name: 'getAddress', desc: 'Query counterfactual address for deterministic smart account offline', inputs: [{ name: 'owner', placeholder: 'address (Wallet Owner)' }, { name: 'salt', placeholder: 'uint256 (Deterministic deployment salt)' }] }
        ];
      default:
        return [];
    }
  };

  const getMethodInputs = (contractName, methodName) => {
    const methods = getContractMethods(contractName);
    const target = methods.find(m => m.name === methodName);
    return target ? target.inputs : [];
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 relative z-10">
        <div className="relative">
          <div className="absolute -inset-4 bg-primary/20 blur-3xl rounded-full -z-10 opacity-50 dark:opacity-30"></div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white flex items-center gap-3">
            Smart Contracts Hub
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
          </h2>
          <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75 mt-1">
            Solidity workspace for compilation, multi-chain deployment, and testing decentralized ERC-4337 Account Abstraction.
          </p>
        </div>
        
        <div className="flex bg-surface/40 backdrop-blur-md p-1.5 rounded-2xl border border-border/50 dark:bg-black/40 dark:border-white/10 shrink-0 shadow-sm relative z-10">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl transition-all duration-300 ${
              activeTab === 'editor'
                ? 'bg-white text-primary shadow-md dark:bg-white/15 dark:text-white dark:shadow-black/50 scale-[1.02]'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-black/5 dark:text-white/50 dark:hover:text-white dark:hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">code</span>
            Solidity Workspace
          </button>
          <button
            onClick={() => setActiveTab('deployed')}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl transition-all duration-300 ${
              activeTab === 'deployed'
                ? 'bg-white text-primary shadow-md dark:bg-white/15 dark:text-white dark:shadow-black/50 scale-[1.02]'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-black/5 dark:text-white/50 dark:hover:text-white dark:hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">dns</span>
            Deployed Registry ({deployedContracts.length})
          </button>
        </div>
      </div>

      {activeTab === 'editor' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
          
          {/* Contracts Explorer List */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-surface/70 backdrop-blur-xl border border-border/50 rounded-2xl p-5 shadow-lg dark:bg-black/40 dark:border-white/10 transition-all duration-500 hover:shadow-xl">
              <span className="text-[11px] font-bold text-outline block mb-3 uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">folder_open</span>
                Contracts Registry
              </span>
              <div className="space-y-2">
                {contractFiles.map((file) => {
                  const isSelected = selectedFile.name === file.name;
                  return (
                    <button
                      key={file.name}
                      onClick={() => setSelectedFile(file)}
                      className={`w-full text-left p-3 rounded-xl border transition-all duration-300 ${
                        isSelected 
                          ? 'bg-gradient-to-r from-primary/10 to-primary/5 border-primary/30 text-primary dark:from-inverse-primary/20 dark:to-inverse-primary/5 dark:border-inverse-primary/40 dark:text-inverse-primary shadow-inner scale-[1.02]' 
                          : 'border-transparent hover:bg-surface-container-low text-on-surface-variant dark:text-inverse-on-surface/60 hover:border-border/50 dark:hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`material-symbols-outlined text-[18px] ${isSelected ? 'text-primary dark:text-inverse-primary' : ''}`}>article</span>
                        <span className="text-xs font-bold font-mono">{file.name}</span>
                      </div>
                      <p className="text-[10px] opacity-70 mt-1 truncate">{file.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compiler settings */}
            <div className="bg-surface/70 backdrop-blur-xl border border-border/50 rounded-2xl p-5 shadow-lg dark:bg-black/40 dark:border-white/10 space-y-5 transition-all duration-500 hover:shadow-xl">
              <span className="text-[11px] font-bold text-outline block uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">settings</span>
                Compiler Settings
              </span>
              
              <div className="group">
                <label className="block text-[10px] text-outline font-semibold mb-1 group-focus-within:text-primary transition-colors">EVM Version Target</label>
                <select 
                  value={evmVersion} 
                  onChange={(e) => setEvmVersion(e.target.value)}
                  className="w-full bg-background/50 border border-border/60 rounded-xl p-2.5 text-xs dark:bg-black/30 dark:border-white/10 dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all outline-none"
                >
                  <option value="shanghai">Shanghai (Default)</option>
                  <option value="paris">Paris</option>
                  <option value="london">London (EIP-1559)</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-2 px-3 bg-background/30 rounded-xl border border-border/30 dark:bg-black/20 dark:border-white/5">
                <span className="text-[10px] text-outline font-semibold">Enable Optimization</span>
                <input 
                  type="checkbox" 
                  checked={optimizer} 
                  onChange={(e) => setOptimizer(e.target.checked)}
                  className="w-4 h-4 rounded text-primary dark:bg-black/20 accent-primary focus:ring-primary transition-all cursor-pointer" 
                />
              </div>

              <div className="group">
                <label className="block text-[10px] text-outline font-semibold mb-1 group-focus-within:text-primary transition-colors">Runs</label>
                <input 
                  type="number" 
                  value={runs} 
                  onChange={(e) => setRuns(Number(e.target.value))} 
                  className="w-full bg-background/50 border border-border/60 rounded-xl p-2.5 text-xs dark:bg-black/30 dark:border-white/10 dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all outline-none"
                />
              </div>
              
              <button
                onClick={handleCompile}
                disabled={compiling}
                className="w-full py-3 bg-gradient-to-r from-primary to-primary/90 text-white text-xs font-bold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 dark:from-primary/80 dark:to-primary/60 shadow-lg shadow-primary/20 hover:shadow-primary/40 disabled:opacity-50 disabled:shadow-none"
              >
                {compiling ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Compiling Contract...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">construction</span>
                    Compile {selectedFile.displayName}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Solidity Code Workspace / Editor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900 border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[560px] relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              
              <div className="bg-slate-950/80 backdrop-blur-md px-4 py-3 border-b border-slate-800/80 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5 group-hover:opacity-100 opacity-70 transition-opacity">
                    <span className="w-3 h-3 rounded-full bg-red-500/80 border border-red-500/20 shadow-inner"></span>
                    <span className="w-3 h-3 rounded-full bg-yellow-500/80 border border-yellow-500/20 shadow-inner"></span>
                    <span className="w-3 h-3 rounded-full bg-green-500/80 border border-green-500/20 shadow-inner"></span>
                  </div>
                  <span className="text-[12px] font-mono font-bold text-slate-300 ml-3 tracking-wide">
                    {selectedFile.name}
                  </span>
                </div>
                <span className="text-[10px] bg-primary/20 border border-primary/20 text-primary-light font-bold px-2 py-0.5 rounded-md font-mono flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                  Solidity 0.8.20
                </span>
              </div>
              
              <div className="flex-1 overflow-auto bg-[#0d1117] p-5 font-mono text-[12px] leading-relaxed text-slate-300 selection:bg-primary/30 custom-scrollbar">
                {loadingCode ? (
                  <div className="h-full flex flex-col justify-center items-center gap-3 text-slate-500">
                    <span className="w-6 h-6 border-2 border-slate-700 border-t-primary rounded-full animate-spin"></span>
                    <span className="animate-pulse tracking-widest text-[10px] uppercase font-bold">Loading Source</span>
                  </div>
                ) : (
                  <pre className="whitespace-pre group-hover:text-slate-200 transition-colors duration-300">{contractCode}</pre>
                )}
              </div>
            </div>
          </div>

          {/* Compilation Diagnostics & Deployment Assistant */}
          <div className="lg:col-span-4 space-y-4">
            {/* Build Output logs */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg min-h-[180px] flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
              
              <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-widest mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">terminal</span>
                Compiler Output Logs
              </span>
              
              <div className="flex-1 bg-black/60 rounded-xl p-4 font-mono text-[11px] text-slate-400 overflow-y-auto max-h-[130px] border border-slate-800/50 custom-scrollbar shadow-inner">
                {compiling && <p className="text-primary-light animate-pulse flex items-center gap-2"><span className="w-2 h-2 bg-primary rounded-full animate-ping"></span> compiling target metadata...</p>}
                {!compiling && !compiledArtifact && (
                  <p className="text-slate-500/80 italic flex flex-col items-center justify-center h-full gap-2 text-center">
                    <span className="material-symbols-outlined text-[24px] opacity-50">data_object</span>
                    Awaiting contract compilation diagnostics.
                  </p>
                )}
                {!compiling && compiledArtifact && (
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <p className="text-emerald-400 font-bold flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">check_circle</span> Compiled {compiledArtifact.name} successfully!</p>
                    <div className="pl-5 border-l-2 border-slate-800 space-y-1 py-1 text-[10px]">
                      <p><span className="text-slate-500">Version:</span> {compiledArtifact.compiler}</p>
                      <p><span className="text-slate-500">EVM:</span> {compiledArtifact.evm_version}</p>
                      <p><span className="text-slate-500">Gas:</span> creation {compiledArtifact.gasEstimates.creation.totalCost}</p>
                    </div>
                    {compiledArtifact.warnings.filter(Boolean).map((warn, i) => (
                      <p key={i} className="text-amber-400 font-semibold bg-amber-400/10 p-2 rounded-lg border border-amber-400/20">⚠ Warning: {warn}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Deployment Config */}
            <div className="bg-surface/70 backdrop-blur-xl border border-border/50 rounded-2xl p-5 shadow-lg dark:bg-black/40 dark:border-white/10 space-y-5 transition-all duration-500 hover:shadow-xl">
              <span className="text-[11px] font-bold text-outline block uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">rocket_launch</span>
                Deployment Assistant
              </span>
              
              <div>
                <label className="block text-[10px] text-outline font-semibold mb-2">Target EVM Chain</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {evmChains.map(chain => {
                    const active = selectedChain.id === chain.id;
                    return (
                      <button
                        key={chain.id}
                        onClick={() => setSelectedChain(chain)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-[11px] transition-all duration-300 ${
                          active
                            ? 'bg-gradient-to-br from-primary/10 to-primary/5 border-primary/40 font-bold dark:from-inverse-primary/20 dark:to-inverse-primary/10 dark:border-inverse-primary/40 dark:text-white shadow-sm scale-[1.02]'
                            : 'border-border/60 hover:border-border hover:bg-surface-container-low dark:border-white/10 dark:hover:border-white/20 dark:text-inverse-on-surface/70'
                        }`}
                      >
                        <span className={`material-symbols-outlined text-[16px] ${chain.color} ${active ? 'animate-pulse' : ''}`}>{chain.icon}</span>
                        <span className="truncate">{chain.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Constructor inputs */}
              {compiledArtifact && getConstructorInputs(selectedFile.displayName).length > 0 && (
                <div className="space-y-3 border-t border-border/50 pt-4 dark:border-white/10 animate-in fade-in slide-in-from-top-2">
                  <span className="block text-[10px] text-outline font-bold uppercase tracking-wider">Constructor Parameters</span>
                  {getConstructorInputs(selectedFile.displayName).map((input, idx) => (
                    <div key={idx} className="group">
                      <label className="block text-[10px] text-outline mb-1 group-focus-within:text-primary transition-colors">{input.name}</label>
                      <input 
                        type="text" 
                        placeholder={input.placeholder}
                        value={constructorArgs[idx] || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setConstructorArgs(prev => {
                            const copy = [...prev];
                            copy[idx] = val;
                            return copy;
                          });
                        }}
                        className="w-full text-xs px-3 py-2.5 border border-border/60 bg-background/50 rounded-xl outline-none dark:bg-black/30 dark:border-white/10 dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-inner"
                      />
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={handleDeploy}
                disabled={!compiledArtifact || deploying}
                className="w-full py-3 bg-gradient-to-r from-success to-emerald-500 text-white text-xs font-bold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:from-slate-500 disabled:to-slate-600 shadow-lg shadow-success/20 hover:shadow-success/40"
              >
                {deploying ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Broadcasting deployment...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">publish</span>
                    Deploy onto {selectedChain.name}
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      ) : (
        /* Deployed Contracts Interactive Hub */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {/* List of active contracts */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-surface/70 backdrop-blur-xl border border-border/50 rounded-2xl p-6 dark:bg-black/40 dark:border-white/10 shadow-lg">
              <h4 className="font-headline-sm text-headline-sm text-on-surface dark:text-white mb-5 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">hub</span>
                Active Deployments
              </h4>
              
              <div className="space-y-3">
                {deployedContracts.map((c) => {
                  const isSelected = selectedDeployedContract?.address === c.address;
                  return (
                    <div
                      key={c.address}
                      onClick={() => setSelectedDeployedContract(c)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all duration-300 group ${
                        isSelected
                          ? 'bg-gradient-to-br from-primary/10 to-transparent border-primary/40 dark:from-inverse-primary/20 dark:border-inverse-primary/40 shadow-md scale-[1.02]'
                          : 'border-border/60 hover:border-border hover:shadow-md bg-surface-bright/50 dark:bg-white/5 dark:border-white/10 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2.5">
                        <span className={`font-bold text-[13px] font-mono transition-colors ${isSelected ? 'text-primary dark:text-inverse-primary' : 'text-on-surface dark:text-white group-hover:text-primary dark:group-hover:text-inverse-primary'}`}>{c.name}</span>
                        <span className="text-[9px] bg-success/15 text-success border border-success/20 px-2 py-0.5 rounded-md font-bold flex items-center gap-1 shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></span>
                          {c.network}
                        </span>
                      </div>
                      
                      <code className="block text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-900/50 p-2 rounded-lg select-all font-mono truncate mb-3 border border-slate-200 dark:border-slate-800 shadow-inner">
                        {c.address}
                      </code>

                      <div className="flex justify-between items-center text-[10px] text-outline pt-3 border-t border-border/40 dark:border-white/10">
                        <span className="font-semibold text-on-surface-variant dark:text-inverse-on-surface">
                          {c.balances.ETH !== undefined ? `${c.balances.ETH} ETH` : ''} 
                          {c.balances.NEXUS !== undefined ? <span className="text-primary ml-1">| {c.balances.NEXUS} NEXUS</span> : ''}
                        </span>
                        <span className="opacity-70 flex items-center gap-1"><span className="material-symbols-outlined text-[10px]">schedule</span>{c.time}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Web3 Form console */}
          <div className="lg:col-span-8 space-y-4">
            {selectedDeployedContract ? (
              <div className="bg-surface/70 backdrop-blur-xl border border-border/50 rounded-2xl p-6 dark:bg-black/40 dark:border-white/10 shadow-xl overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
                
                <div className="pb-5 border-b border-border/50 dark:border-white/10 flex justify-between items-end mb-6 relative z-10">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-on-surface dark:text-white flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">data_object</span>
                      ABI Interface Playground
                    </h3>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                      <code className="text-[11px] text-outline font-mono block bg-background/50 dark:bg-black/30 px-2 py-0.5 rounded border border-border/40 dark:border-white/5">
                        {selectedDeployedContract.name} @ {selectedDeployedContract.address.substring(0,6)}...{selectedDeployedContract.address.substring(38)}
                      </code>
                    </div>
                  </div>
                  
                  <span className="text-[10px] font-mono bg-surface-container/80 px-3 py-1.5 rounded-lg border border-border/50 dark:bg-black/40 dark:border-white/10 text-on-surface-variant dark:text-inverse-on-surface/70 shadow-sm flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[12px]">public</span>
                    EVM: {selectedDeployedContract.network}
                  </span>
                </div>

                <form onSubmit={handleInteract} className="space-y-6 relative z-10">
                  {/* Select function */}
                  <div className="group">
                    <label className="block text-[11px] font-bold tracking-wider uppercase text-outline mb-2 group-focus-within:text-primary transition-colors">Function Method</label>
                    <div className="relative">
                      <select
                        value={consoleMethod}
                        onChange={(e) => {
                          const m = e.target.value;
                          setConsoleMethod(m);
                          setConsoleResult(null);
                          setConsoleArgs(getMethodInputs(selectedDeployedContract.name, m).map(() => ''));
                        }}
                        className="w-full rounded-xl border border-border/60 p-3.5 text-xs bg-background/80 dark:bg-black/30 dark:border-white/10 dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all outline-none appearance-none shadow-sm cursor-pointer"
                      >
                        {getContractMethods(selectedDeployedContract.name).map(m => (
                          <option key={m.name} value={m.name}>{m.name}() — {m.desc}</option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-3.5 text-outline pointer-events-none">expand_more</span>
                    </div>
                  </div>

                  {/* Function Arguments Inputs */}
                  {getMethodInputs(selectedDeployedContract.name, consoleMethod).length > 0 && (
                    <div className="space-y-4 bg-surface-container-low/50 dark:bg-black/20 p-5 rounded-2xl border border-border/40 dark:border-white/5 shadow-inner animate-in zoom-in-95 duration-200">
                      <span className="block text-[11px] font-bold text-outline uppercase tracking-wider mb-2 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px]">input</span>
                        Method Inputs
                      </span>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {getMethodInputs(selectedDeployedContract.name, consoleMethod).map((input, idx) => (
                          <div key={idx} className="group">
                            <label className="block text-[10px] font-semibold text-outline mb-1.5 group-focus-within:text-primary transition-colors">{input.name}</label>
                            <input 
                              type="text" 
                              placeholder={input.placeholder}
                              value={consoleArgs[idx] || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setConsoleArgs(prev => {
                                  const copy = [...prev];
                                  copy[idx] = val;
                                  return copy;
                                });
                              }}
                              required
                              className="w-full text-xs px-3.5 py-2.5 border border-border/60 bg-background/80 rounded-xl outline-none dark:bg-black/40 dark:border-white/10 dark:text-white focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={interacting}
                    className="w-full py-3.5 bg-gradient-to-r from-primary to-primary/80 text-white rounded-xl font-bold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-primary/20 hover:shadow-primary/40 group overflow-hidden relative"
                  >
                    <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-out"></div>
                    {interacting ? (
                      <>
                        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        Executing Web3 call...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[20px]">send</span>
                        Write Transaction / Call Method
                      </>
                    )}
                  </button>
                </form>

                {/* Console Log Result Terminal */}
                <div className="mt-8 pt-6 border-t border-border/50 dark:border-white/10 space-y-3 relative z-10">
                  <span className="text-[11px] font-bold text-outline block uppercase tracking-wider flex items-center gap-2">
                    <span className="material-symbols-outlined text-[14px]">receipt_long</span>
                    Transaction Status Log
                  </span>
                  
                  <div className="bg-[#0a0a0a] border border-slate-800 text-slate-300 rounded-2xl p-5 font-mono text-[11px] space-y-3 overflow-hidden shadow-2xl relative">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
                    <p className="text-slate-500 flex items-center gap-2">
                      <span className="text-primary-light">❯</span> Console listening on Web3 JSON-RPC provider...
                    </p>
                    
                    {consoleResult && (
                      <div className="space-y-3 animate-in slide-in-from-bottom-2 fade-in duration-300 mt-2">
                        <div className="flex items-center gap-2 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                          <span className={`w-2.5 h-2.5 rounded-full ${consoleResult.success ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]'}`}></span>
                          <span className={`font-bold tracking-wider ${consoleResult.success ? 'text-emerald-400' : 'text-rose-500'}`}>
                            {consoleResult.success ? 'TRANSACTION_CONFIRMED' : 'TRANSACTION_REVERTED'}
                          </span>
                          <span className="text-[10px] text-slate-500 ml-auto bg-black/40 px-2 py-0.5 rounded">{consoleResult.timestamp}</span>
                        </div>
                        
                        {consoleResult.txHash && (
                          <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800/80 space-y-1.5 transition-all hover:bg-slate-800/50">
                            <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">tag</span> Transaction Hash</span>
                            <code className="text-primary-light select-all break-all block text-[11px]">
                              {consoleResult.txHash}
                            </code>
                          </div>
                        )}

                        <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800/80 space-y-1.5 transition-all hover:bg-slate-800/50">
                          <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">output</span> Response Payload</span>
                          <p className="text-slate-200 text-[11px] leading-relaxed break-words">
                            {consoleResult.message}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    <div ref={consoleEndRef} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surface/50 backdrop-blur-md border border-border/50 rounded-2xl p-16 text-center text-on-surface-variant dark:bg-black/20 dark:border-white/10 dark:text-inverse-on-surface/50 shadow-inner flex flex-col items-center justify-center min-h-[400px]">
                <div className="w-20 h-20 bg-surface-container-low dark:bg-white/5 rounded-full flex items-center justify-center mb-4 shadow-lg border border-border/50 dark:border-white/10">
                  <span className="material-symbols-outlined text-[40px] text-outline opacity-60">info</span>
                </div>
                <h4 className="text-lg font-bold text-on-surface dark:text-white mb-2">No active deployed contracts</h4>
                <p className="text-sm opacity-75 max-w-xs mx-auto">Switch to the Solidity Workspace to compile and deploy your first smart contract.</p>
                
                <button 
                  onClick={() => setActiveTab('editor')}
                  className="mt-6 px-5 py-2.5 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-colors border border-primary/20"
                >
                  Go to Workspace
                </button>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Signature consent window */}
      {showSignatureRequest && signaturePayload && (
        <div className="fixed inset-0 z-50 flex justify-center items-center p-4 bg-on-surface/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-surface border border-border/50 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden dark:bg-[#121212] dark:border-white/10 animate-in zoom-in-95 duration-300 relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-primary-light"></div>
            
            <div className="bg-surface-container-low/50 p-6 border-b border-border/50 flex items-center gap-4 dark:bg-white/5 dark:border-white/5 relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/10 rounded-full blur-2xl"></div>
              
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0 shadow-inner">
                <span className="material-symbols-outlined text-primary text-[28px]">verified_user</span>
              </div>
              <div>
                <h3 className="font-bold text-base text-on-surface dark:text-white">Web3 Consent Signature</h3>
                <p className="text-[11px] text-outline mt-0.5">Authorize institutional contract deployment payload</p>
              </div>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="space-y-3.5 bg-background dark:bg-black/40 p-5 rounded-2xl border border-border/40 dark:border-white/5 font-mono text-[12px] shadow-inner">
                <div className="flex justify-between items-center border-b border-border/40 dark:border-white/5 pb-2">
                  <span className="text-outline uppercase text-[10px] font-bold">Action:</span>
                  <span className="font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-md">{signaturePayload.action}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-outline uppercase text-[10px] font-bold">Contract:</span>
                  <span className="font-bold text-on-surface dark:text-white">{signaturePayload.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-outline uppercase text-[10px] font-bold">Network:</span>
                  <span className="font-bold text-emerald-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    {signaturePayload.network}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-outline uppercase text-[10px] font-bold">Gas Limit:</span>
                  <span className="text-on-surface dark:text-slate-300 bg-surface-container px-2 py-0.5 rounded-md dark:bg-white/5">{signaturePayload.gasLimit}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-outline uppercase text-[10px] font-bold">Estimated Fee:</span>
                  <span className="text-on-surface font-bold dark:text-white">{signaturePayload.cost}</span>
                </div>
                
                {signaturePayload.args.length > 0 && (
                  <div className="border-t border-border/40 pt-3 mt-3 dark:border-white/5">
                    <span className="text-outline block mb-2 uppercase text-[10px] font-bold">Parameters:</span>
                    <div className="space-y-1.5 bg-surface-container-low dark:bg-black/30 p-2.5 rounded-xl border border-border/30 dark:border-white/5">
                      {signaturePayload.args.map((arg, idx) => (
                        <p key={idx} className="text-slate-600 dark:text-slate-400 font-semibold truncate text-[11px] flex items-center gap-2" title={arg}>
                          <span className="w-1 h-1 rounded-full bg-primary/50"></span>
                          {arg}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowSignatureRequest(false)}
                  className="px-5 py-3.5 border border-border/60 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all dark:border-white/10 dark:hover:bg-white/5 dark:hover:text-white"
                >
                  Reject
                </button>
                <button
                  onClick={confirmDeploySignature}
                  className="flex-1 py-3.5 bg-gradient-to-r from-primary to-primary-light text-white text-xs font-bold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-primary/30 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">draw</span>
                  Sign & Broadcast
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
