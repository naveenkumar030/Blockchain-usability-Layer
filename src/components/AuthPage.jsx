import React, { useState } from 'react';
import { loginUser, registerUser, verifyOtp, forgotPassword, resetPassword } from '../api';

export default function AuthPage({ onLoginSuccess }) {
  const [isLoginTab, setIsLoginTab] = useState(true);
  
  // Phase state: 'credentials', 'otp', 'forgot_password', or 'reset_password'
  const [authPhase, setAuthPhase] = useState('credentials');
  
  // Form values
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  
  // Feedback States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const toggleTab = () => {
    setIsLoginTab(!isLoginTab);
    setAuthPhase('credentials');
    setError('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setOtpCode('');
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(email);
      setAuthPhase('reset_password');
      setSuccessMsg('A password reset code has been sent to your email.');
      setPassword('');
      setConfirmPassword('');
      setOtpCode('');
    } catch (err) {
      setError(err.message || 'Failed to request password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!otpCode.trim() || otpCode.length !== 6) {
      setError('Please enter a valid 6-digit code.');
      return;
    }
    if (!password.trim()) {
      setError('New password is required.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email, otpCode, password);
      setSuccessMsg('Password reset successfully! Redirecting to Sign In...');
      setPassword('');
      setConfirmPassword('');
      setOtpCode('');
      setTimeout(() => {
        setIsLoginTab(true);
        setAuthPhase('credentials');
        setSuccessMsg('');
      }, 2500);
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetOtp = async () => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await forgotPassword(email);
      setSuccessMsg('A new password reset code has been dispatched to your email.');
    } catch (err) {
      setError(err.message || 'Failed to resend reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    
    // Validations
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    if (!isLoginTab) {
      if (!name.trim()) {
        setError('Name field is required.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isLoginTab) {
        // Login Request
        const data = await loginUser(email, password);
        if (data.status === 'otp_required') {
          // Switch view to OTP input
          setAuthPhase('otp');
          setSuccessMsg('A 6-digit verification code has been dispatched to your email.');
        } else if (data.status === 'success') {
          localStorage.setItem('nexus_user', JSON.stringify(data.user));
          onLoginSuccess(data.user);
        }
      } else {
        // Registration Request
        const data = await registerUser(name, email, password);
        if (data.status === 'success') {
          setSuccessMsg('Account registered successfully! Please sign in with your credentials.');
          
          // Redirect to sign in after 2.5s
          setTimeout(() => {
            toggleTab();
          }, 2500);
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!otpCode.trim() || otpCode.length !== 6) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    setLoading(true);

    try {
      const data = await verifyOtp(email, otpCode);
      if (data.status === 'success') {
        localStorage.setItem('nexus_user', JSON.stringify(data.user));
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const data = await loginUser(email, password);
      if (data.status === 'otp_required') {
        setSuccessMsg('A new verification code has been dispatched to your email.');
      }
    } catch (err) {
      setError(err.message || 'Failed to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface dark:bg-[#0b1c30] flex flex-col justify-center items-center p-4 relative overflow-hidden transition-colors duration-300">
      
      {/* Background Decorative Pulsing Light Circles */}
      <div className="absolute top-1/4 left-1/4 w-[350px] h-[350px] bg-primary/10 dark:bg-primary/20 rounded-full blur-3xl animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-deep-teal/10 dark:bg-deep-teal/20 rounded-full blur-3xl animate-pulse pointer-events-none" style={{ animationDelay: '1.5s' }}></div>

      {/* Main Auth Container */}
      <div className="w-full max-w-md relative z-10">
        
        {/* Logo and Headings */}
        <div className="text-center mb-8">
          <h1 className="font-headline-xl text-headline-xl font-extrabold text-primary dark:text-inverse-primary tracking-tight">
            Nexus Protocol
          </h1>
          <p className="text-label-md text-on-surface-variant dark:text-inverse-on-surface/60 mt-1.5 uppercase tracking-wider font-semibold">
            Enterprise Web3 Control Panel
          </p>
        </div>

        {/* Auth Box */}
        <div className="bg-surface border border-border/80 rounded-2xl shadow-2xl overflow-hidden glass-card dark:bg-[#15273e] dark:border-white/10 p-8 transition-all duration-300">
          
          {authPhase === 'credentials' && (
            <>
              {/* Form Tabs Toggle */}
              <div className="flex bg-surface-container/60 dark:bg-black/20 p-1 rounded-xl mb-6">
                <button
                  onClick={() => !isLoginTab && toggleTab()}
                  className={`flex-1 py-2.5 rounded-lg text-label-md font-semibold transition-all ${
                    isLoginTab
                      ? 'bg-surface text-primary shadow-sm dark:bg-[#213145] dark:text-white'
                      : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => isLoginTab && toggleTab()}
                  className={`flex-1 py-2.5 rounded-lg text-label-md font-semibold transition-all ${
                    !isLoginTab
                      ? 'bg-surface text-primary shadow-sm dark:bg-[#213145] dark:text-white'
                      : 'text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/50 dark:hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleFormSubmit} className="space-y-4">
                
                {/* Name field (Sign Up only) */}
                {!isLoginTab && (
                  <div className="animate-in slide-in-from-top-2 duration-200">
                    <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                        person
                      </span>
                      <input
                        type="text"
                        required
                        placeholder="Enter name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                      mail
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="name@enterprise.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70">
                      Password
                    </label>
                    {isLoginTab && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthPhase('forgot_password');
                          setError('');
                          setSuccessMsg('');
                        }}
                        className="text-xs font-semibold text-primary hover:underline dark:text-inverse-primary"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                      lock
                    </span>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Confirm Password (Sign Up only) */}
                {!isLoginTab && (
                  <div className="animate-in slide-in-from-top-2 duration-200">
                    <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                        lock_reset
                      </span>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Error alerts */}
                {error && (
                  <div className="bg-danger/10 border border-danger/20 p-3 rounded-lg text-xs font-semibold text-danger flex items-center gap-1.5 animate-shake">
                    <span className="material-symbols-outlined text-[16px]">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Success alerts */}
                {successMsg && (
                  <div className="bg-success/10 border border-success/20 p-3 rounded-lg text-xs font-semibold text-success flex items-center gap-1.5 animate-bounce">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-6 shadow-md shadow-primary/20 dark:bg-surface-tint"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Processing request...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">
                        {isLoginTab ? 'arrow_forward' : 'how_to_reg'}
                      </span>
                      {isLoginTab ? 'Next' : 'Register Account'}
                    </>
                  )}
                </button>

              </form>
            </>
          )}

          {authPhase === 'otp' && (
            /* OTP Verification Screen */
            <div className="animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center mb-6">
                <span className="material-symbols-outlined text-[48px] text-primary dark:text-inverse-primary mb-2">
                  mark_email_read
                </span>
                <h3 className="font-semibold text-headline-sm text-on-surface dark:text-white">
                  Enter 2FA Security Code
                </h3>
                <p className="text-xs text-on-surface-variant dark:text-inverse-on-surface/60 mt-1 max-w-[280px] mx-auto">
                  A verification code has been dispatched to <span className="font-bold text-primary dark:text-inverse-primary">{email}</span>.
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5 text-center">
                    6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-center tracking-[12px] text-headline-md font-bold py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                  />
                </div>

                {/* Feedback banners */}
                {error && (
                  <div className="bg-danger/10 border border-danger/20 p-3 rounded-lg text-xs font-semibold text-danger flex items-center gap-1.5 animate-shake">
                    <span className="material-symbols-outlined text-[16px]">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="bg-success/10 border border-success/20 p-3 rounded-lg text-xs font-semibold text-success flex items-center gap-1.5 animate-pulse">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-primary/20 dark:bg-surface-tint"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Verifying session...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">verified_user</span>
                      Verify and Log In
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-center justify-between text-xs font-semibold">
                <button
                  onClick={() => setAuthPhase('credentials')}
                  className="text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  Back to Sign In
                </button>
                <button
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="text-primary hover:underline dark:text-inverse-primary disabled:opacity-50"
                >
                  Resend OTP Code
                </button>
              </div>
            </div>
          )}

          {authPhase === 'forgot_password' && (
            /* Forgot Password Screen */
            <div className="animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center mb-6">
                <span className="material-symbols-outlined text-[48px] text-primary dark:text-inverse-primary mb-2 animate-pulse">
                  lock_reset
                </span>
                <h3 className="font-semibold text-headline-sm text-on-surface dark:text-white">
                  Reset Password
                </h3>
                <p className="text-xs text-on-surface-variant dark:text-inverse-on-surface/60 mt-1 max-w-[280px] mx-auto">
                  Provide your account's email address and we will dispatch a validation code to reset your password.
                </p>
              </div>

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                      mail
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="name@enterprise.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Feedback banners */}
                {error && (
                  <div className="bg-danger/10 border border-danger/20 p-3 rounded-lg text-xs font-semibold text-danger flex items-center gap-1.5 animate-shake">
                    <span className="material-symbols-outlined text-[16px]">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="bg-success/10 border border-success/20 p-3 rounded-lg text-xs font-semibold text-success flex items-center gap-1.5 animate-pulse">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-primary/20 dark:bg-surface-tint"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Sending reset code...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">send</span>
                      Send Reset Code
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 text-center text-xs font-semibold">
                <button
                  onClick={() => {
                    setAuthPhase('credentials');
                    setError('');
                    setSuccessMsg('');
                  }}
                  className="text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white flex items-center justify-center gap-1.5 mx-auto"
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  Back to Sign In
                </button>
              </div>
            </div>
          )}

          {authPhase === 'reset_password' && (
            /* Reset Password Screen */
            <div className="animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center mb-6">
                <span className="material-symbols-outlined text-[48px] text-primary dark:text-inverse-primary mb-2">
                  lock_open
                </span>
                <h3 className="font-semibold text-headline-sm text-on-surface dark:text-white">
                  Enter New Password
                </h3>
                <p className="text-xs text-on-surface-variant dark:text-inverse-on-surface/60 mt-1 max-w-[280px] mx-auto">
                  A reset code has been dispatched to <span className="font-bold text-primary dark:text-inverse-primary">{email}</span>.
                </p>
              </div>

              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5 text-center">
                    6-Digit Reset Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-center tracking-[12px] text-headline-md font-bold py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                      lock
                    </span>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-outline dark:text-inverse-on-surface/70 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[20px] dark:text-inverse-on-surface/40">
                      lock_reset
                    </span>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full text-label-md pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/50 focus:ring-1 focus:ring-primary dark:bg-black/10 dark:border-white/10 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Feedback banners */}
                {error && (
                  <div className="bg-danger/10 border border-danger/20 p-3 rounded-lg text-xs font-semibold text-danger flex items-center gap-1.5 animate-shake">
                    <span className="material-symbols-outlined text-[16px]">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="bg-success/10 border border-success/20 p-3 rounded-lg text-xs font-semibold text-success flex items-center gap-1.5 animate-pulse">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-primary/20 dark:bg-surface-tint"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Resetting password...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">verified_user</span>
                      Reset Password
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-center justify-between text-xs font-semibold">
                <button
                  onClick={() => {
                    setAuthPhase('credentials');
                    setError('');
                    setSuccessMsg('');
                  }}
                  className="text-on-surface-variant hover:text-on-surface dark:text-inverse-on-surface/60 dark:hover:text-white flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  Back to Sign In
                </button>
                <button
                  onClick={handleResendResetOtp}
                  disabled={loading}
                  className="text-primary hover:underline dark:text-inverse-primary disabled:opacity-50"
                >
                  Resend Code
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer info text */}
        <p className="text-center text-[11px] text-on-surface-variant/80 dark:text-inverse-on-surface/40 mt-6">
          Nexus Protocol secure authentication gateway. All transactions and actions are cryptographically logged under multi-sig supervision policies.
        </p>

      </div>
    </div>
  );
}
