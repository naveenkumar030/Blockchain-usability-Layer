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
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface dark:text-white">Smart Contracts Hub</h2>
          <p className="text-body-lg text-on-surface-variant dark:text-inverse-on-surface/75">
            Solidity workspace for compilation, multi-chain deployment, and testing decentralized ERC-4337 Account Abstraction.
          </p>
        </div>
        
        <div className="flex bg-surface-container/60 p-1 rounded-xl border border-border dark:bg-black/20 dark:border-white/10 shrink-0">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'editor'
                ? 'bg-surface text-primary shadow-sm dark:bg-white/10 dark:text-white'
                : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/55'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">code</span>
            Solidity Workspace
          </button>
          <button
            onClick={() => setActiveTab('deployed')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'deployed'
                ? 'bg-surface text-primary shadow-sm dark:bg-white/10 dark:text-white'
                : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/55'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">dns</span>
            Deployed Registry ({deployedContracts.length})
          </button>
        </div>
      </div>

      {activeTab === 'editor' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Contracts Explorer List */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10">
              <span className="text-[11px] font-bold text-outline block mb-3 uppercase tracking-wider">Contracts Registry</span>
              <div className="space-y-2">
                {contractFiles.map((file) => {
                  const isSelected = selectedFile.name === file.name;
                  return (
                    <button
                      key={file.name}
                      onClick={() => setSelectedFile(file)}
                      className={`w-full text-left p-3 rounded-lg border transition-all ${
                        isSelected 
                          ? 'bg-primary/5 border-primary/20 text-primary dark:bg-inverse-primary/10 dark:border-inverse-primary/20 dark:text-inverse-primary' 
                          : 'border-transparent hover:bg-surface-container-low text-on-surface-variant dark:text-inverse-on-surface/60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px]">article</span>
                        <span className="text-xs font-bold font-mono">{file.name}</span>
                      </div>
                      <p className="text-[10px] opacity-70 mt-1 truncate">{file.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compiler settings */}
            <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 space-y-4">
              <span className="text-[11px] font-bold text-outline block uppercase tracking-wider">Compiler Settings</span>
              
              <div>
                <label className="block text-[10px] text-outline font-semibold mb-1">EVM Version Target</label>
                <select 
                  value={evmVersion} 
                  onChange={(e) => setEvmVersion(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-2 text-xs dark:bg-black/20 dark:border-white/10 dark:text-white"
                >
                  <option value="shanghai">Shanghai (Default)</option>
                  <option value="paris">Paris</option>
                  <option value="london">London (EIP-1559)</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[10px] text-outline font-semibold">Enable Optimization</span>
                <input 
                  type="checkbox" 
                  checked={optimizer} 
                  onChange={(e) => setOptimizer(e.target.checked)}
                  className="w-4 h-4 rounded text-primary dark:bg-black/20 accent-primary" 
                />
              </div>

              <div>
                <label className="block text-[10px] text-outline font-semibold mb-1">Runs</label>
                <input 
                  type="number" 
                  value={runs} 
                  onChange={(e) => setRuns(Number(e.target.value))} 
                  className="w-full bg-background border border-border rounded-lg p-2 text-xs dark:bg-black/20 dark:border-white/10 dark:text-white"
                />
              </div>
              
              <button
                onClick={handleCompile}
                disabled={compiling}
                className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 dark:bg-surface-tint"
              >
                {compiling ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Compiling Contract...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">construction</span>
                    Compile {selectedFile.displayName}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Solidity Code Workspace / Editor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-surface border border-border rounded-xl overflow-hidden dark:bg-inverse-surface dark:border-white/10 flex flex-col h-[520px]">
              <div className="bg-surface-container-low px-4 py-2 border-b border-border flex justify-between items-center dark:bg-black/20 dark:border-white/10">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-400"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-green-400"></span>
                  <span className="text-[11px] font-mono font-bold text-on-surface-variant dark:text-inverse-on-surface/50 ml-2">
                    {selectedFile.name}
                  </span>
                </div>
                <span className="text-[9px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded font-mono dark:bg-inverse-primary/20 dark:text-inverse-primary">
                  Solidity 0.8.20
                </span>
              </div>
              
              <div className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-300 selection:bg-primary/30">
                {loadingCode ? (
                  <div className="h-full flex flex-col justify-center items-center gap-2 text-slate-500">
                    <span className="w-5 h-5 border-2 border-slate-700 border-t-slate-400 rounded-full animate-spin"></span>
                    Loading contract source...
                  </div>
                ) : (
                  <pre className="whitespace-pre">{contractCode}</pre>
                )}
              </div>
            </div>
          </div>

          {/* Compilation Diagnostics & Deployment Assistant */}
          <div className="lg:col-span-4 space-y-4">
            {/* Build Output logs */}
            <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 min-h-[160px] flex flex-col justify-between">
              <span className="text-[11px] font-bold text-outline block uppercase tracking-wider mb-2">Compiler Output Logs</span>
              
              <div className="flex-1 bg-black/5 dark:bg-black/30 rounded-lg p-3 font-mono text-[10px] text-on-surface-variant dark:text-inverse-on-surface/60 overflow-y-auto max-h-[110px]">
                {compiling && <p className="text-primary dark:text-inverse-primary animate-pulse">{'>>>'} Solc compiler executing target metadata...</p>}
                {!compiling && !compiledArtifact && (
                  <p className="text-slate-400">Awaiting contract compilation diagnostics. Set parameters and click Compile.</p>
                )}
                {!compiling && compiledArtifact && (
                  <div className="space-y-1">
                    <p className="text-success font-bold">✓ Compiled {compiledArtifact.name} successfully!</p>
                    <p className="text-outline">Compiler Version: {compiledArtifact.compiler}</p>
                    <p className="text-outline">EVM: {compiledArtifact.evm_version} | Gas: creation {compiledArtifact.gasEstimates.creation.totalCost}</p>
                    {compiledArtifact.warnings.filter(Boolean).map((warn, i) => (
                      <p key={i} className="text-warning font-semibold">⚠ Warning: {warn}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Deployment Config */}
            <div className="bg-surface border border-border rounded-xl p-4 dark:bg-inverse-surface dark:border-white/10 space-y-4">
              <span className="text-[11px] font-bold text-outline block uppercase tracking-wider">Deployment Assistant</span>
              
              <div>
                <label className="block text-[10px] text-outline font-semibold mb-1">Target EVM Chain</label>
                <div className="grid grid-cols-2 gap-2">
                  {evmChains.map(chain => {
                    const active = selectedChain.id === chain.id;
                    return (
                      <button
                        key={chain.id}
                        onClick={() => setSelectedChain(chain)}
                        className={`flex items-center gap-1.5 p-2 rounded-lg border text-left text-[10px] transition-all ${
                          active
                            ? 'bg-primary/5 border-primary/20 font-bold dark:bg-inverse-primary/10 dark:border-inverse-primary/20 dark:text-white'
                            : 'border-border hover:bg-surface-container-low dark:border-white/5 dark:text-inverse-on-surface/60'
                        }`}
                      >
                        <span className={`material-symbols-outlined text-[14px] ${chain.color}`}>{chain.icon}</span>
                        <span className="truncate">{chain.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Constructor inputs */}
              {compiledArtifact && getConstructorInputs(selectedFile.displayName).length > 0 && (
                <div className="space-y-2 border-t border-border pt-3 dark:border-white/5">
                  <span className="block text-[10px] text-outline font-semibold">Constructor Parameters</span>
                  {getConstructorInputs(selectedFile.displayName).map((input, idx) => (
                    <div key={idx}>
                      <label className="block text-[9px] text-outline mb-0.5">{input.name}</label>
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
                        className="w-full text-xs px-2.5 py-2 border border-border bg-background rounded-lg outline-none dark:bg-black/20 dark:border-white/10 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={handleDeploy}
                disabled={!compiledArtifact || deploying}
                className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 dark:bg-surface-tint"
              >
                {deploying ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Broadcasting deployment...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">publish</span>
                    Deploy onto {selectedChain.name}
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      ) : (
        /* Deployed Contracts Interactive Hub */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* List of active contracts */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
              <h4 className="font-headline-sm text-headline-sm text-on-surface dark:text-white mb-4">Active Deployed Contracts</h4>
              
              <div className="space-y-3">
                {deployedContracts.map((c) => {
                  const isSelected = selectedDeployedContract?.address === c.address;
                  return (
                    <div
                      key={c.address}
                      onClick={() => setSelectedDeployedContract(c)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-primary/5 border-primary/30 dark:bg-inverse-primary/10 dark:border-inverse-primary/20'
                          : 'border-border hover:border-border-variant bg-surface-bright dark:bg-white/5 dark:border-white/10'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-xs text-on-surface dark:text-white font-mono">{c.name}</span>
                        <span className="text-[9px] bg-success/15 text-success px-2 py-0.5 rounded-full font-bold">
                          {c.network}
                        </span>
                      </div>
                      
                      <code className="block text-[10px] text-primary select-all font-mono truncate mb-3 dark:text-inverse-primary">
                        {c.address}
                      </code>

                      <div className="flex justify-between items-center text-[10px] text-outline pt-2 border-t border-border/30 dark:border-white/5">
                        <span>Balance: {c.balances.ETH !== undefined ? `${c.balances.ETH} ETH` : ''} {c.balances.NEXUS !== undefined ? `| ${c.balances.NEXUS} NEXUS` : ''}</span>
                        <span>{c.time}</span>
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
              <div className="bg-surface border border-border rounded-xl p-gutter dark:bg-inverse-surface dark:border-white/10">
                <div className="pb-4 border-b border-border dark:border-white/10 flex justify-between items-center mb-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-on-surface dark:text-white">
                      ABI Interface Playground
                    </h3>
                    <code className="text-xs text-outline font-mono block mt-1">
                      {selectedDeployedContract.name} @ {selectedDeployedContract.address}
                    </code>
                  </div>
                  
                  <span className="text-[10px] font-mono bg-surface-container/50 px-2.5 py-1 rounded border border-border/50 dark:bg-black/20 dark:border-white/10 text-on-surface-variant dark:text-inverse-on-surface/50">
                    Target EVM: {selectedDeployedContract.network}
                  </span>
                </div>

                <form onSubmit={handleInteract} className="space-y-6">
                  {/* Select function */}
                  <div>
                    <label className="block text-xs font-semibold text-outline mb-1.5">Function Method</label>
                    <select
                      value={consoleMethod}
                      onChange={(e) => {
                        const m = e.target.value;
                        setConsoleMethod(m);
                        setConsoleResult(null);
                        setConsoleArgs(getMethodInputs(selectedDeployedContract.name, m).map(() => ''));
                      }}
                      className="w-full rounded-xl border border-border p-3 text-xs bg-background dark:bg-black/20 dark:border-white/10 dark:text-white"
                    >
                      {getContractMethods(selectedDeployedContract.name).map(m => (
                        <option key={m.name} value={m.name}>{m.name}() — {m.desc}</option>
                      ))}
                    </select>
                  </div>

                  {/* Function Arguments Inputs */}
                  {getMethodInputs(selectedDeployedContract.name, consoleMethod).length > 0 && (
                    <div className="space-y-3 bg-surface-container-low/50 dark:bg-black/10 p-4 rounded-xl border border-border/40 dark:border-white/5">
                      <span className="block text-[11px] font-bold text-outline uppercase tracking-wider mb-1">Inputs</span>
                      
                      {getMethodInputs(selectedDeployedContract.name, consoleMethod).map((input, idx) => (
                        <div key={idx}>
                          <label className="block text-xs text-outline mb-1.5">{input.name}</label>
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
                            className="w-full text-xs px-3 py-2.5 border border-border bg-background rounded-lg outline-none dark:bg-black/20 dark:border-white/10 dark:text-white focus:border-primary"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={interacting}
                    className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 dark:bg-surface-tint"
                  >
                    {interacting ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        Executing Web3 call...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[18px]">dns</span>
                        Write Transaction / Call Method
                      </>
                    )}
                  </button>
                </form>

                {/* Console Log Result Terminal */}
                <div className="mt-8 pt-6 border-t border-border dark:border-white/10 space-y-3">
                  <span className="text-[11px] font-bold text-outline block uppercase tracking-wider">Transaction Status Log</span>
                  
                  <div className="bg-slate-950 text-slate-300 rounded-xl p-4 font-mono text-[11px] space-y-2.5 overflow-hidden">
                    <p className="text-slate-500">{'>>>'} Console listening on Web3 JSON-RPC provider...</p>
                    
                    {consoleResult && (
                      <div className="space-y-1.5 animate-in fade-in duration-200">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${consoleResult.success ? 'bg-success' : 'bg-error'}`}></span>
                          <span className={`font-bold ${consoleResult.success ? 'text-success' : 'text-error'}`}>
                            {consoleResult.success ? 'TRANSACTION_CONFIRMED' : 'TRANSACTION_REVERTED'}
                          </span>
                          <span className="text-[10px] text-slate-500 ml-auto">{consoleResult.timestamp}</span>
                        </div>
                        
                        {consoleResult.txHash && (
                          <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800 space-y-1">
                            <span className="block text-[9px] text-slate-500 font-bold uppercase">Transaction Hash</span>
                            <code className="text-primary select-all break-all block dark:text-inverse-primary text-[10px]">
                              {consoleResult.txHash}
                            </code>
                          </div>
                        )}

                        <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800 space-y-1">
                          <span className="block text-[9px] text-slate-500 font-bold uppercase">Response Payload</span>
                          <p className="text-slate-200 text-[10.5px] leading-relaxed">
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
              <div className="bg-surface border border-border rounded-xl p-12 text-center text-on-surface-variant dark:bg-inverse-surface dark:border-white/10 dark:text-inverse-on-surface/50">
                <span className="material-symbols-outlined text-[48px] text-outline mb-2">info</span>
                <p className="text-sm font-semibold">No active deployed contracts.</p>
                <p className="text-xs opacity-75 mt-1">Go compile and deploy a contract in the Solidity Workspace.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Signature consent window */}
      {showSignatureRequest && signaturePayload && (
        <div className="fixed inset-0 z-50 flex justify-center items-center p-4 bg-on-surface/40 backdrop-blur-xs">
          <div className="bg-surface border border-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden dark:bg-inverse-surface dark:border-white/10 animate-in zoom-in-95 duration-200">
            <div className="bg-primary/5 p-5 border-b border-border flex items-center gap-3 dark:bg-inverse-primary/5 dark:border-white/5">
              <span className="material-symbols-outlined text-primary dark:text-inverse-primary text-[28px]">verified_user</span>
              <div>
                <h3 className="font-bold text-sm text-on-surface dark:text-white">Web3 Consent Signature</h3>
                <p className="text-[10px] text-outline">Authorize institutional contract deployment payload</p>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-3 bg-surface-container-low dark:bg-black/20 p-4 rounded-xl border border-border/40 dark:border-white/5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-outline">Action:</span>
                  <span className="font-bold text-on-surface dark:text-white">{signaturePayload.action}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-outline">Contract:</span>
                  <span className="font-bold text-on-surface dark:text-white">{signaturePayload.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-outline">Network:</span>
                  <span className="font-bold text-success">{signaturePayload.network}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-outline">Gas Limit:</span>
                  <span className="text-on-surface dark:text-white">{signaturePayload.gasLimit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-outline">Estimated Fee:</span>
                  <span className="text-on-surface dark:text-white">{signaturePayload.cost}</span>
                </div>
                
                {signaturePayload.args.length > 0 && (
                  <div className="border-t border-border/40 pt-2.5 mt-2.5 dark:border-white/5">
                    <span className="text-outline block mb-1">Parameters:</span>
                    {signaturePayload.args.map((arg, idx) => (
                      <p key={idx} className="text-slate-500 font-semibold truncate" title={arg}>• {arg}</p>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={confirmDeploySignature}
                  className="flex-1 py-3 bg-primary text-white text-xs font-bold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all dark:bg-surface-tint"
                >
                  Sign & Broadcast
                </button>
                <button
                  onClick={() => setShowSignatureRequest(false)}
                  className="px-4 py-3 border border-border rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low transition-all dark:border-white/10"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
