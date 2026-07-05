export async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!res.ok) {
    const errorText = await res.text();
    let message = 'API request failed';
    try {
      const parsed = JSON.parse(errorText);
      if (parsed.detail) message = parsed.detail;
    } catch (e) {}
    throw new Error(message);
  }
  return res.json();
}

export const loginUser = (email, password) => apiFetch('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
});

export const registerUser = (name, email, password) => apiFetch('/api/auth/register', {
  method: 'POST',
  body: JSON.stringify({ name, email, password }),
});

export const verifyOtp = (email, otp) => apiFetch('/api/auth/verify-otp', {
  method: 'POST',
  body: JSON.stringify({ email, otp }),
});

export const forgotPassword = (email) => apiFetch('/api/auth/forgot-password', {
  method: 'POST',
  body: JSON.stringify({ email }),
});

export const resetPassword = (email, otp, newPassword) => apiFetch('/api/auth/reset-password', {
  method: 'POST',
  body: JSON.stringify({ email, otp, new_password: newPassword }),
});

export const getMetrics = () => apiFetch('/api/metrics');
export const getHealth = () => apiFetch('/api/health');
export const getAssets = () => apiFetch('/api/assets');
export const getLogs = () => apiFetch('/api/logs');

export const createLog = (tx) => apiFetch('/api/logs', {
  method: 'POST',
  body: JSON.stringify(tx),
});

export const speedUpLog = (id) => apiFetch(`/api/logs/${id}/speedup`, {
  method: 'PUT',
});

export const cancelLog = (id) => apiFetch(`/api/logs/${id}/cancel`, {
  method: 'PUT',
});

export const getWallets = () => apiFetch('/api/wallets');

export const provisionWallet = (label, initialEth) => apiFetch('/api/wallets', {
  method: 'POST',
  body: JSON.stringify({ label, initial_eth: initialEth }),
});

export const transferAssets = (from_wallet, to_wallet, custom_to_address, asset, amount) => apiFetch('/api/wallets/transfer', {
  method: 'POST',
  body: JSON.stringify({ from_wallet, to_wallet, custom_to_address, asset, amount }),
});

export const getLedger = () => apiFetch('/api/ledger');
export const getSecurity = () => apiFetch('/api/security');

export const addIpWhitelist = (ip) => apiFetch('/api/security/ip', {
  method: 'POST',
  body: JSON.stringify({ ip }),
});

export const removeIpWhitelist = (ip) => apiFetch(`/api/security/ip/${ip}`, {
  method: 'DELETE',
});

export const toggleFirewall = (enabled) => apiFetch('/api/security/firewall', {
  method: 'PUT',
  body: JSON.stringify({ enabled }),
});

export const updateMultiSig = (policy) => apiFetch('/api/security/multisig', {
  method: 'PUT',
  body: JSON.stringify({ policy }),
});

export const getContractsCode = (name) => apiFetch(`/api/contracts/code?name=${name}`);
export const getDeployedContracts = () => apiFetch('/api/contracts/deployed');

export const compileContract = (name, settings = {}) => apiFetch('/api/contracts/compile', {
  method: 'POST',
  body: JSON.stringify({ name, ...settings }),
});

export const deployContract = (name, network, constructorArgs) => apiFetch('/api/contracts/deploy', {
  method: 'POST',
  body: JSON.stringify({ name, network, constructor_args: constructorArgs }),
});

export const interactContract = (address, method, args) => apiFetch('/api/contracts/interact', {
  method: 'POST',
  body: JSON.stringify({ address, method, args }),
});

