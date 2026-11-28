import React, { useState } from 'react';
import Dashboard from './components/Dashboard.jsx';

function App() {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('hms_patient_session');
    return saved ? JSON.parse(saved) : null;
  });

  const [loginRole, setLoginRole] = useState('patient'); // 'patient' | 'admin' | 'doctor'
  const [viewMode, setViewMode] = useState('login'); // 'login' | 'signup'
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Form input element tracking bindings
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    // Strict front-end admin privilege safety guard checks
    if (loginRole === 'admin' && viewMode === 'login') {
      const lowEmail = email.toLowerCase();
      if (!lowEmail.includes('admin') && !lowEmail.includes('staff') && !lowEmail.includes('manager')) {
        setError('🚫 Access Denied: Admin paths require administrative credentials.');
        return;
      }
    }

    const endpoint = viewMode === 'signup' ? 'register' : 'login';
    const payload = viewMode === 'signup' 
      ? { name, email, password, age, gender, role: loginRole }
      : { email, password };

    try {
      const response = await fetch(`http://localhost:5000/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Authentication failed.');
      
      if (viewMode === 'signup') {
        setSuccessMessage(`✅ Account profile for ${name} registered! Please sign in.`);
        setViewMode('login');
        setPassword('');
        // Reset email format template dynamically back to standard parameters after signup
        if (loginRole === 'doctor') setEmail('doctor@hospital.com');
        else if (loginRole === 'admin') setEmail('admin@hospital.com');
        else setEmail('');
      } else {
        const runtimeUser = { 
          ...data.user, 
          role: loginRole 
        };
        sessionStorage.setItem('hms_patient_session', JSON.stringify(runtimeUser));
        setUser(runtimeUser);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  // 🔥 INTELLIGENT GATEWAY EMAIL TEMPLATE ROUTING ENGINE
  const changeRoleTab = (targetRole) => {
    setLoginRole(targetRole);
    setViewMode('login');
    setError('');
    setSuccessMessage('');
    setPassword('');

    if (targetRole === 'admin') {
      setEmail('admin@hospital.com'); // Auto-fills clean template for Admin
    } else if (targetRole === 'doctor') {
      setEmail('doctor@hospital.com'); // Auto-fills clean template for Doctors
    } else {
      setEmail(''); // Patients get a completely blank input box to write their own
    }
  };

  if (user) {
    return (
      <Dashboard 
        user={user} 
        onLogout={() => { 
          sessionStorage.removeItem('hms_patient_session'); 
          setUser(null); 
          changeRoleTab('patient'); 
        }} 
      />
    );
  }

  // Visual UI dynamic indicator parameters
  const activeColor = loginRole === 'patient' ? '#2563eb' : loginRole === 'admin' ? '#0f172a' : '#0891b2';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc', fontFamily: '"Inter", sans-serif', padding: '20px' }}>
      <div style={{ backgroundColor: '#fff', padding: '40px', borderRadius: '24px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)', width: '100%', maxWidth: '440px', border: '1px solid #e2e8f0' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ backgroundColor: activeColor, width: '48px', height: '48px', borderRadius: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', color: '#fff', marginBottom: '12px', transition: 'background-color 0.2s' }}>🏥</div>
          <h2 style={{ margin: '0 0 6px 0', color: '#0f172a', fontWeight: '800', fontSize: '24px', letterSpacing: '-0.5px' }}>HMS Access Gateway</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px', fontWeight: '500' }}>Select authorization pathway node below</p>
        </div>

        {/* 🎛️ 3-Way Selector Panel Buttons Switch */}
        <div style={{ display: 'flex', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '12px', marginBottom: '28px', gap: '4px' }}>
          {['patient', 'admin', 'doctor'].map((r) => (
            <button key={r} type="button" onClick={() => changeRoleTab(r)} style={{ flex: 1, padding: '12px 10px', borderRadius: '10px', border: 'none', fontSize: '14px', fontWeight: '600', cursor: 'pointer', textTransform: 'capitalize', backgroundColor: loginRole === r ? activeColor : 'transparent', color: loginRole === r ? '#fff' : '#64748b', transition: 'all 0.2s ease' }}>
              {r}
            </button>
          ))}
        </div>

        {error && <div style={{ backgroundColor: '#fef2f2', padding: '12px 14px', borderRadius: '10px', color: '#b91c1c', fontSize: '13px', marginBottom: '20px', fontWeight: '500', border: '1px solid #fca5a5' }}>⚠️ {error}</div>}
        {successMessage && <div style={{ backgroundColor: '#f0fdf4', padding: '12px 14px', borderRadius: '10px', color: '#16a34a', fontSize: '13px', marginBottom: '20px', fontWeight: '500', border: '1px solid #86efac' }}>{successMessage}</div>}

        <form onSubmit={handleAuthSubmit}>
          {viewMode === 'signup' && (
            <>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px', color: '#334155' }}>Full Identity Name:</label>
                <input type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. John Doe" style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '14px', outline: 'none' }} />
              </div>
              {loginRole === 'patient' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px', color: '#334155' }}>Age:</label>
                    <input type="number" required value={age} onChange={e => setAge(e.target.value)} placeholder="Years" style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '14px', outline: 'none' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px', color: '#334155' }}>Gender:</label>
                    <select value={gender} onChange={e => setGender(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontSize: '14px', outline: 'none', height: '45px' }}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px', color: '#334155' }}>Email Address:</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder={loginRole === 'patient' ? "name@example.com" : `${loginRole}@hospital.com`} style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '14px', outline: 'none' }} />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px', color: '#334155' }}>Secure Password:</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '14px', outline: 'none' }} />
          </div>

          <button type="submit" style={{ width: '100%', color: '#fff', border: 'none', padding: '14px', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', backgroundColor: activeColor, transition: 'background-color 0.2s', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            {viewMode === 'login' ? `Sign In as ${loginRole.toUpperCase()}` : `Register New ${loginRole.toUpperCase()} Account`}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '20px' }}>
          <button type="button" onClick={() => setViewMode(viewMode === 'login' ? 'signup' : 'login')} style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '13.5px', fontWeight: '600', cursor: 'pointer', outline: 'none' }}>
            {viewMode === 'login' ? 'Add New Operational Profile' : '← Return to Portal Sign In'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default App;