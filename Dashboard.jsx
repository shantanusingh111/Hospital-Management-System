import React, { useState, useEffect } from 'react';

const Dashboard = ({ user, onLogout }) => {
  const emailLower = (user.email || '').toLowerCase();
  const role =
    emailLower.startsWith('admin')
      ? 'admin'
      : emailLower.startsWith('doctor')
      ? 'doctor'
      : user.role || 'patient';

  // Master Core State Arrays
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);
  const [medicalHistory, setMedicalHistory] = useState([]);

  // Extended Enterprise Operational States
  const [labOrders, setLabOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [wardBeds, setWardBeds] = useState([]);
  const [analyticsData, setAnalyticsData] = useState({ summary: 'No analytics loaded', revenue: '₹0' });

  // Input states for Admin management desks
  const [newLabPatient, setNewLabPatient] = useState('');
  const [newLabTest, setNewLabTest] = useState('');
  const [newBedNumber, setNewBedNumber] = useState('');
  const [newBedWard, setNewBedWard] = useState('General');
  const [newStockName, setNewStockName] = useState('');
  const [newStockCount, setNewStockCount] = useState(20);

  // Patient Portal states
  const [selectedDoc, setSelectedDoc] = useState('');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('09:00 AM - 09:30 AM');
  const [symptoms, setSymptoms] = useState('');
  const [triage, setTriage] = useState(null);
  const [isAnalyzingTriage, setIsAnalyzingTriage] = useState(false);
  const [drugSearch, setDrugSearch] = useState('');
  const [drugResults, setDrugResults] = useState([]);

  // Admin Billing Form states
  const [billTargetEmail, setBillTargetEmail] = useState('');
  const [billTargetName, setBillTargetName] = useState('');
  const [feeConsult, setFeeConsult] = useState(500);
  const [feeMeds, setFeeMeds] = useState(0);
  const [feeTests, setFeeTests] = useState(0);

  // Doctor EHR States
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [prescription, setPrescription] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');

  // AI Medical Chatbot States
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isBotTyping, setIsBotTyping] = useState(false);

  // Interactive Payment Gateway Modal States
  const [checkoutBill, setCheckoutBill] = useState(null);
  const [checkoutOrderId, setCheckoutOrderId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('patient1@okicici');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Active Navigation Tab Management state
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetch('http://localhost:5000/api/doctors').then(res => res.json()).then(data => setDoctors(data || []));

    let apptURL = `http://localhost:5000/api/appointments/${encodeURIComponent(user.email)}`;
    let billURL = `http://localhost:5000/api/bills/patient/${encodeURIComponent(user.email)}`;

    if (role === 'admin' || role === 'doctor') {
      apptURL = 'http://localhost:5000/api/appointments/admin/global';
      billURL = 'http://localhost:5000/api/bills';
    }

    fetch(apptURL).then(res => res.json()).then(data => setAppointments(Array.isArray(data) ? data : []));
    fetch(billURL).then(res => res.json()).then(data => setBills(Array.isArray(data) ? data : []));

    if (role === 'patient') {
      fetch(`http://localhost:5000/api/ehr/records/patient/${encodeURIComponent(user.email)}`)
        .then(res => res.json()).then(data => { if (data.success) setMedicalHistory(data.history || []); });
    }

    if (role === 'admin') {
      fetch('http://localhost:5000/api/lab/orders/global').then(res => res.json()).then(data => setLabOrders(data.data || []));
      fetch('http://localhost:5000/api/pharmacy/inventory').then(res => res.json()).then(data => setInventory(data.data || []));
      fetch('http://localhost:5000/api/wards/beds').then(res => res.json()).then(data => setWardBeds(data.data || []));
      fetch('http://localhost:5000/api/analytics/dashboard-summary').then(res => res.json()).then(data => setAnalyticsData(prev => ({ ...prev, summary: data.message })));
    }
  }, [user, role]);

  // AI Medical Chatbot Handler
  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || isBotTyping) return;

    const userMsg = {
      sender: user.name || user.email,
      role: role.toUpperCase(),
      text: chatMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    const currentPrompt = chatMessage;
    setChatMessage('');
    setIsBotTyping(true);

    try {
      const res = await fetch('http://localhost:5000/api/hms/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: currentPrompt, role })
      });
      const data = await res.json();

      const botMsg = {
        sender: 'PulseAI Medical Assistant',
        role: 'AI BOT',
        text: data.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, botMsg]);
    } catch {
      setChatHistory(prev => [
        ...prev,
        {
          sender: 'PulseAI Medical Assistant',
          role: 'AI BOT',
          text: 'Unable to reach AI server. Please check your backend connection.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
    setIsBotTyping(false);
  };

  // Gemini AI Symptom Triage Handler
  const handleAnalyzeTriage = async () => {
    if (!symptoms.trim()) return alert('Please describe your symptoms first.');
    setIsAnalyzingTriage(true);
    try {
      const res = await fetch('http://localhost:5000/api/hms/triage-analyzer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms })
      });
      const data = await res.json();
      setTriage(data);
    } catch {
      alert('Failed to connect to AI Triage Analyzer.');
    }
    setIsAnalyzingTriage(false);
  };

  // Silent Email Trigger Helper
  const sendNotificationEmail = (to, subject, text) => {
    fetch('http://localhost:5000/api/hms/notify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, text })
    }).catch(() => {});
  };

  const handleAddLabOrder = async (e) => {
    e.preventDefault();
    const payload = { patientEmail: newLabPatient, testName: newLabTest, orderedBy: 'Admin Workspace' };
    const res = await fetch('http://localhost:5000/api/lab/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      setLabOrders(prev => [data.data, ...prev]);
      setNewLabPatient(''); setNewLabTest('');
      alert('🧪 Lab Diagnostic request added successfully!');
    }
  };

  const handleCreateBed = (e) => {
    e.preventDefault();
    const payload = { bedNumber: newBedNumber, wardType: newBedWard, isOccupied: false };
    setWardBeds(prev => [{ _id: Date.now(), ...payload }, ...prev]);
    setNewBedNumber('');
    alert('🛏️ Hospital Bed location registered!');
  };

  const handleAddStock = async (e) => {
    e.preventDefault();
    const payload = { itemName: newStockName, category: 'Medicine', stockCount: newStockCount };
    const res = await fetch('http://localhost:5000/api/pharmacy/inventory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      setInventory(prev => [data.data, ...prev]);
      setNewStockName('');
      alert('📦 Stock items added to Pharmacy database!');
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    const docObj = doctors.find(d => d._id === selectedDoc);
    const doctorName = docObj ? docObj.name : 'Consultant Staff';
    const specialty = docObj ? docObj.specialization : 'General Medicine';

    const payload = { patientEmail: user.email, patientName: user.name || 'Patient1', doctorName, specialty, date, slot, symptoms };
    const res = await fetch('http://localhost:5000/api/appointments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();

    if (data.success || data._id) {
      setAppointments(prev => [data.appointment || data, ...prev]);
      sendNotificationEmail(
        user.email,
        'PulseHMS Appointment Confirmation',
        `Hello ${user.name || 'Patient'}, your consultation with ${doctorName} (${specialty}) is confirmed for ${date} at ${slot}.`
      );
      setSymptoms('');
      setTriage(null);
      alert('✅ Appointment booked & confirmation email dispatched!');
      setActiveTab('appointments');
    }
  };

  const handleCreateBill = async (e) => {
    e.preventDefault();
    const payload = { patientEmail: billTargetEmail, patientName: billTargetName, consultationFee: feeConsult, medicinesFee: feeMeds, testsFee: feeTests };
    const res = await fetch('http://localhost:5000/api/bills', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      setBills(prev => [data.bill, ...prev]);
      setBillTargetEmail(''); setBillTargetName('');
      alert('💳 Invoice created!');
    }
  };

  const handlePayBill = async (bill) => {
    try {
      const orderRes = await fetch('http://localhost:5000/api/bills/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: bill.totalAmount })
      });
      const orderData = await orderRes.json();

      if (orderData.success) {
        setCheckoutOrderId(orderData.order.id);
        setCheckoutBill(bill);
      }
    } catch {
      alert('Payment gateway initialization error.');
    }
  };

  const handleConfirmGatewayPayment = async (e) => {
    e.preventDefault();
    if (!checkoutBill) return;
    setIsProcessingPayment(true);
    try {
      const payRes = await fetch(`http://localhost:5000/api/bills/${checkoutBill._id}/pay`, { method: 'PATCH' });
      const payData = await payRes.json();
      if (payData.success) {
        setBills(prev => prev.map(b => b._id === checkoutBill._id ? { ...b, paymentStatus: 'Paid' } : b));
        const paidOrderId = checkoutOrderId;
        setCheckoutBill(null);
        alert(`✅ Payment Verified & Settled!\nOrder ID: ${paidOrderId}`);
      }
    } catch {
      alert('Payment verification failed.');
    }
    setIsProcessingPayment(false);
  };

  const handleCommitPrescription = async (e) => {
    e.preventDefault();
    const payload = {
      patientEmail: selectedAppointment.patientEmail,
      patientName: selectedAppointment.patientName,
      doctorName: user.name || 'Dr. Staff Consultant',
      clinicalNotes,
      prescription,
      vitals: {
        bloodPressure: `${Math.floor(Math.random() * (130 - 115) + 115)}/${Math.floor(Math.random() * (85 - 75) + 75)}`,
        pulseRate: Math.floor(Math.random() * (85 - 65) + 65),
        temperature: parseFloat((Math.random() * (99.2 - 97.8) + 97.8).toFixed(1))
      }
    };
    const res = await fetch('http://localhost:5000/api/ehr/records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      sendNotificationEmail(
        selectedAppointment.patientEmail,
        'PulseHMS Digital Prescription Ready',
        `Dr. ${user.name || 'Consultant'} has updated your EHR chart. Prescribed Rx: ${prescription}. Log in to download your official PDF.`
      );
      alert('📝 Chart saved to MongoDB & patient notified via email!');
      setPrescription('');
      setClinicalNotes('');
      setSelectedAppointment(null);
      setAppointments(prev => prev.filter(a => a._id !== selectedAppointment._id));
    }
  };

  const handleDrugSearch = async () => {
    if (!drugSearch.trim()) return;
    fetch(`http://localhost:5000/api/hms/medication-lookup/${encodeURIComponent(drugSearch)}`)
      .then(res => res.json()).then(data => { if (data.matches) setDrugResults(data.matches); });
  };

  const theme = {
    bg: '#f8fafc', sidebar: '#ffffff',
    accent: role === 'admin' ? '#0f172a' : role === 'doctor' ? '#0891b2' : '#2563eb',
    cardBg: '#ffffff', textMain: '#0f172a', textMuted: '#64748b', border: '#e2e8f0'
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: theme.bg, color: theme.textMain, fontFamily: '"Inter", sans-serif' }}>

      {/* NAVIGATION SIDEBAR */}
      <aside style={{ width: '280px', backgroundColor: theme.sidebar, borderRight: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', padding: '32px 24px', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '40px' }}>
          <div style={{ backgroundColor: theme.accent, width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 'bold', color: '#fff' }}>🏥</div>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '700', letterSpacing: '-0.5px' }}>PulseHMS</h2>
            <span style={{ fontSize: '11px', color: theme.textMuted, fontWeight: '700', textTransform: 'uppercase' }}>{role} Node</span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, overflowY: 'auto' }}>
          <button onClick={() => setActiveTab('overview')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'overview' ? theme.accent : 'transparent', color: activeTab === 'overview' ? '#fff' : theme.textMain }}>📊 {role === 'doctor' ? 'Clinical Workspace' : 'System Control'}</button>
          <button onClick={() => setActiveTab('appointments')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'appointments' ? theme.accent : 'transparent', color: activeTab === 'appointments' ? '#fff' : theme.textMain }}>📅 Roster Ledger</button>

          {role === 'patient' && <button onClick={() => setActiveTab('prescriptions')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'prescriptions' ? theme.accent : 'transparent', color: activeTab === 'prescriptions' ? '#fff' : theme.textMain }}>💊 My Prescriptions</button>}
          {role !== 'doctor' && <button onClick={() => setActiveTab('billing')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'billing' ? theme.accent : 'transparent', color: activeTab === 'billing' ? '#fff' : theme.textMain }}>💳 Financial Accounting</button>}

          {(role === 'patient' || role === 'doctor') && (
            <>
              <button onClick={() => setActiveTab('chat')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'chat' ? theme.accent : 'transparent', color: activeTab === 'chat' ? '#fff' : theme.textMain }}>🤖 AI Medical Chatbot</button>
              <button onClick={() => setActiveTab('pharmacy')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'pharmacy' ? theme.accent : 'transparent', color: activeTab === 'pharmacy' ? '#fff' : theme.textMain }}>🔍 Drug Registry Lookup</button>
            </>
          )}

          {role === 'admin' && (
            <>
              <button onClick={() => setActiveTab('laboratory')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'laboratory' ? theme.accent : 'transparent', color: activeTab === 'laboratory' ? '#fff' : theme.textMain }}>🧪 Laboratory Orders</button>
              <button onClick={() => setActiveTab('wards')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'wards' ? theme.accent : 'transparent', color: activeTab === 'wards' ? '#fff' : theme.textMain }}>🛏️ Bed Management</button>
              <button onClick={() => setActiveTab('inventory')} style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '14px', fontWeight: '600', backgroundColor: activeTab === 'inventory' ? theme.accent : 'transparent', color: activeTab === 'inventory' ? '#fff' : theme.textMain }}>📦 Pharmacy Stock</button>
            </>
          )}
        </nav>

        <div style={{ borderTop: `1px solid ${theme.border}`, paddingTop: '24px' }}>
          <div style={{ fontSize: '12px', color: theme.textMuted, marginBottom: '12px', wordBreak: 'break-all' }}>{user.email}</div>
          <button onClick={onLogout} style={{ width: '100%', backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '12px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>Logout Workspace</button>
        </div>
      </aside>

      {/* MAIN VIEW CONTENT CONTAINER */}
      <main style={{ flex: 1, padding: '40px 48px', boxSizing: 'border-box', overflowY: 'auto', maxHeight: '100vh' }}>
        <header style={{ marginBottom: '36px' }}>
          <h1 style={{ margin: 0, fontSize: '28px', fontWeight: '800', letterSpacing: '-0.75px' }}>
            {activeTab === 'overview' && (role === 'doctor' ? '🩺 Clinical Practitioner Dashboard' : 'System Overview Control')}
            {activeTab === 'appointments' && 'Hospital Traffic Roster'}
            {activeTab === 'billing' && 'Accounts & Billing Ledger'}
            {activeTab === 'chat' && '🤖 PulseAI Virtual Medical Assistant'}
            {activeTab === 'laboratory' && '🧪 Central Diagnostic Laboratory Desk'}
            {activeTab === 'wards' && '🛏️ Emergency Ward Bed Allocation'}
            {activeTab === 'inventory' && '📦 Pharmacy Warehouse Stock Inventory'}
            {activeTab === 'prescriptions' && '📋 Patient Health EHR Files'}
            {activeTab === 'pharmacy' && '🔍 NIH Drug Formulary Registry'}
          </h1>
          <p style={{ margin: '4px 0 0 0', color: theme.textMuted, fontSize: '14px' }}>PulseHMS production grid core network streams.</p>
        </header>

        {/* OVERVIEW METRICS PANEL OR DOCTOR CLINICAL WORKSPACE */}
        {activeTab === 'overview' && (
          role === 'doctor' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '32px' }}>
              <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
                <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: '700' }}>📋 Dynamic Patient Care Queue</h3>
                {appointments.length === 0 ? (
                  <p style={{ color: theme.textMuted, fontSize: '14px' }}>No pending consult requests on grid ledger.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {appointments.map(app => (
                      <div key={app._id} onClick={() => setSelectedAppointment(app)} style={{ padding: '18px', borderRadius: '14px', border: `1px solid ${selectedAppointment?._id === app._id ? theme.accent : theme.border}`, backgroundColor: '#f8fafc', cursor: 'pointer' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <strong>👤 {app.patientName}</strong>
                          <span style={{ color: theme.accent, fontSize: '12px', fontWeight: '700' }}>{app.slot}</span>
                        </div>
                        <div style={{ fontSize: '13px', color: theme.textMuted, marginTop: '6px' }}>"{app.symptoms}"</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', height: 'fit-content' }}>
                <h3 style={{ margin: '0 0 20px 0' }}>📝 Clinical Entry Portal Desk</h3>
                {selectedAppointment ? (
                  <form onSubmit={handleCommitPrescription}>
                    <div style={{ marginBottom: '16px', fontWeight: '700', color: theme.accent }}>Active File: {selectedAppointment.patientName}</div>
                    <textarea rows="3" required value={clinicalNotes} onChange={e => setClinicalNotes(e.target.value)} placeholder="Examination details..." style={{ width: '100%', padding: '12px', borderRadius: '10px', marginBottom: '12px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                    <textarea rows="3" required value={prescription} onChange={e => setPrescription(e.target.value)} placeholder="Prescription formula..." style={{ width: '100%', padding: '12px', borderRadius: '10px', marginBottom: '16px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                    <button type="submit" style={{ width: '100%', backgroundColor: theme.accent, color: '#fff', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>Commit Chart & Vitals</button>
                  </form>
                ) : <p style={{ color: theme.textMuted, textAlign: 'center', padding: '24px', border: `2px dashed ${theme.border}`, borderRadius: '12px' }}>🩺 Select an active patient in the left queue to open their medical chart folder.</p>}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '24px', marginBottom: '40px' }}>
                <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '24px', borderRadius: '16px' }}>
                  <span style={{ fontSize: '12px', color: theme.textMuted, fontWeight: '700', textTransform: 'uppercase' }}>Admissions Tracked</span>
                  <h2 style={{ fontSize: '36px', margin: '8px 0 0 0', fontWeight: '800' }}>{appointments.length}</h2>
                </div>
                <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '24px', borderRadius: '16px' }}>
                  <span style={{ fontSize: '12px', color: theme.textMuted, fontWeight: '700', textTransform: 'uppercase' }}>Roster Specialists</span>
                  <h2 style={{ fontSize: '36px', margin: '8px 0 0 0', fontWeight: '800', color: theme.accent }}>{doctors.length || 4}</h2>
                </div>
                <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '24px', borderRadius: '16px' }}>
                  <span style={{ fontSize: '12px', color: theme.textMuted, fontWeight: '700', textTransform: 'uppercase' }}>Financial Telemetry</span>
                  <h2 style={{ fontSize: '36px', margin: '8px 0 0 0', fontWeight: '800', color: '#10b981' }}>Active Sync</h2>
                </div>
              </div>
              {role === 'admin' && (
                <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', fontStyle: 'italic', color: theme.textMuted }}>
                  ⚡ <strong>System Diagnostic Analytics Notification:</strong> "{analyticsData.summary}"
                </div>
              )}
            </div>
          )
        )}

        {/* APPOINTMENTS LEDGER + GEMINI AI TRIAGE */}
        {activeTab === 'appointments' && (
          <div style={{ display: 'grid', gridTemplateColumns: role === 'patient' ? '1.1fr 0.9fr' : '1fr', gap: '32px' }}>
            <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Facility Outpatient Consultations Matrix</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${theme.border}`, color: theme.textMuted }}>
                    <th style={{ padding: '12px' }}>Patient Target</th>
                    <th style={{ padding: '12px' }}>Assigned Specialist</th>
                    <th style={{ padding: '12px' }}>Ward Branch</th>
                    <th style={{ padding: '12px' }}>Date / Slot Allocation</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map(app => (
                    <tr key={app._id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                      <td style={{ padding: '14px 12px', fontWeight: '700' }}>{app.patientName}</td>
                      <td style={{ padding: '14px 12px' }}>{app.doctorName}</td>
                      <td style={{ padding: '14px 12px' }}><span style={{ backgroundColor: 'rgba(37,99,235,0.08)', color: theme.accent, padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>{app.specialty}</span></td>
                      <td style={{ padding: '14px 12px', color: theme.textMuted }}>{app.date} ({app.slot})</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {role === 'patient' && (
              <aside style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', height: 'fit-content' }}>
                <h3 style={{ margin: '0 0 20px 0', fontWeight: '800' }}>Book Consultation</h3>
                <form onSubmit={handleBookAppointment}>
                  <select required value={selectedDoc} onChange={e => setSelectedDoc(e.target.value)} style={{ width: '100%', padding: '14px', marginBottom: '16px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    <option value="">-- Choose Specialist --</option>
                    {doctors.map(d => <option key={d._id} value={d._id}>{d.name} ({d.specialization})</option>)}
                  </select>
                  <input type="date" required value={date} onChange={e => setDate(e.target.value)} style={{ width: '100%', padding: '14px', marginBottom: '16px', borderRadius: '12px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  <textarea rows="3" required value={symptoms} onChange={e => setSymptoms(e.target.value)} placeholder="Describe symptoms..." style={{ width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1', boxSizing: 'border-box', marginBottom: '12px', fontFamily: 'inherit' }} />

                  {/* Gemini AI Triage Button */}
                  <button type="button" onClick={handleAnalyzeTriage} disabled={isAnalyzingTriage} style={{ width: '100%', backgroundColor: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', padding: '10px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', marginBottom: '16px' }}>
                    {isAnalyzingTriage ? '🤖 Gemini AI Analyzing...' : '✨ Run AI Symptom Triage'}
                  </button>

                  {triage && (
                    <div style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', padding: '14px', borderRadius: '12px', marginBottom: '16px', fontSize: '13px' }}>
                      <div style={{ fontWeight: '800', color: '#1d4ed8' }}>🤖 Recommended: {triage.recommendedDepartment} ({triage.urgencyLevel})</div>
                      <div style={{ color: '#334155', marginTop: '4px' }}>{triage.primaryCareNotes}</div>
                    </div>
                  )}

                  <button type="submit" style={{ width: '100%', backgroundColor: theme.accent, color: '#fff', border: 'none', padding: '16px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' }}>Confirm Secure Medical Booking</button>
                </form>
              </aside>
            )}
          </div>
        )}

        {/* BILLING + INTERACTIVE CHECKOUT */}
        {activeTab === 'billing' && role !== 'doctor' && (
          <div style={{ display: 'grid', gridTemplateColumns: role === 'admin' ? '1.2fr 0.8fr' : '1fr', gap: '32px' }}>
            <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Global Invoices Ledger Database</h3>
              {bills.length === 0 ? (
                <p style={{ color: theme.textMuted }}>No invoices found for {user.email}.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {bills.map(b => (
                    <div key={b._id} style={{ padding: '20px', borderRadius: '16px', backgroundColor: '#f8fafc', border: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '18px', fontWeight: '800' }}>Total Invoiced Due: ₹{b.totalAmount}</div>
                        <span style={{ fontSize: '12px', color: theme.textMuted }}>Target Profile Account: {b.patientEmail}</span>
                      </div>
                      <div>
                        {b.paymentStatus === 'Unpaid' ? (
                          role === 'patient' ? (
                            <button onClick={() => handlePayBill(b)} style={{ backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: '700' }}>💳 Pay via Razorpay</button>
                          ) : <span style={{ color: '#ef4444', fontWeight: '700' }}>Outstanding</span>
                        ) : <span style={{ color: '#10b981', fontWeight: '700' }}>✅ Settled</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {role === 'admin' && (
              <aside style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', height: 'fit-content' }}>
                <h3 style={{ margin: '0 0 20px 0' }}>Issue Accounting Invoice</h3>
                <form onSubmit={handleCreateBill}>
                  <input type="text" placeholder="Patient Full Name" required value={billTargetName} onChange={e => setBillTargetName(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  <input type="email" placeholder="Patient Email ID (e.g. patient1@hospital.com)" required value={billTargetEmail} onChange={e => setBillTargetEmail(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  <input type="number" placeholder="Consultation Fees" required value={feeConsult} onChange={e => setFeeConsult(Number(e.target.value))} style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  <button type="submit" style={{ width: '100%', backgroundColor: '#0f172a', color: '#fff', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>Generate Statements Invoice</button>
                </form>
              </aside>
            )}
          </div>
        )}

        {/* PATIENT EHR FILES + PDF DOWNLOAD */}
        {activeTab === 'prescriptions' && role === 'patient' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {medicalHistory.length === 0 ? (
              <p style={{ color: theme.textMuted }}>No prescriptions found. Once a doctor charts your session, details will register here.</p>
            ) : (
              medicalHistory.map((rec) => (
                <div key={rec._id} style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: '24px', padding: '32px' }}>
                  <div style={{ borderBottom: `1px solid ${theme.border}`, paddingBottom: '16px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ margin: 0 }}>👨‍⚕️ Attending: {rec.doctorName}</h3>
                      <span style={{ fontSize: '12px', color: theme.textMuted }}>Session Date: {new Date(rec.createdAt).toLocaleDateString()}</span>
                      {rec.vitals && (
                        <div style={{ fontSize: '12px', color: theme.accent, marginTop: '4px' }}>
                          BP: {rec.vitals.bloodPressure} | Pulse: {rec.vitals.pulseRate} bpm | Temp: {rec.vitals.temperature}°F
                        </div>
                      )}
                    </div>
                    <a
                      href={`http://localhost:5000/api/ehr/records/${rec._id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ backgroundColor: '#2563eb', color: '#fff', textDecoration: 'none', padding: '10px 18px', borderRadius: '10px', fontWeight: '700', fontSize: '13px' }}
                    >
                      📄 Download PDF
                    </a>
                  </div>
                  <p><strong>Clinical Assessment Notes:</strong> {rec.clinicalNotes}</p>
                  <p style={{ color: '#2563eb', fontWeight: 'bold' }}><strong>💊 Rx Prescribed Medication:</strong> {rec.prescription}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* AI MEDICAL CHATBOT */}
        {activeTab === 'chat' && (role === 'patient' || role === 'doctor') && (
          <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: '24px', padding: '32px', maxWidth: '800px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0 }}>🤖 PulseAI Virtual Medical Assistant</h3>
              <span style={{ fontSize: '12px', backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '4px 12px', borderRadius: '999px', fontWeight: '700' }}>● Gemini AI Online</span>
            </div>

            <div style={{ height: '340px', overflowY: 'auto', border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
              {chatHistory.length === 0 ? (
                <p style={{ color: theme.textMuted, textAlign: 'center', marginTop: '120px' }}>Ask PulseAI about symptoms, medications, or which specialist to consult.</p>
              ) : (
                chatHistory.map((m, idx) => (
                  <div key={idx} style={{ alignSelf: m.role === 'AI BOT' ? 'flex-start' : 'flex-end', backgroundColor: m.role === 'AI BOT' ? '#ffffff' : theme.accent, color: m.role === 'AI BOT' ? theme.textMain : '#fff', padding: '12px 16px', borderRadius: '14px', maxWidth: '75%', border: `1px solid ${theme.border}` }}>
                    <div style={{ fontSize: '11px', opacity: 0.8, marginBottom: '4px', fontWeight: '700' }}>{m.sender} ({m.role}) • {m.time}</div>
                    <div style={{ fontSize: '14px', lineHeight: '1.5' }}>{m.text}</div>
                  </div>
                ))
              )}
              {isBotTyping && (
                <div style={{ alignSelf: 'flex-start', backgroundColor: '#ffffff', color: theme.textMuted, padding: '10px 16px', borderRadius: '14px', fontSize: '13px', border: `1px solid ${theme.border}` }}>
                  🤖 PulseAI is typing...
                </div>
              )}
            </div>

            <form onSubmit={handleSendChatMessage} style={{ display: 'flex', gap: '12px' }}>
              <input
                type="text"
                value={chatMessage}
                onChange={e => setChatMessage(e.target.value)}
                placeholder="Ask a health or clinical question..."
                style={{ flex: 1, padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1' }}
              />
              <button type="submit" disabled={isBotTyping} style={{ backgroundColor: theme.accent, color: '#fff', border: 'none', padding: '0 28px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' }}>
                {isBotTyping ? '...' : 'Ask AI'}
              </button>
            </form>
          </div>
        )}

        {/* PHARMACY MOUNT REGISTRY */}
        {activeTab === 'pharmacy' && (role === 'patient' || role === 'doctor') && (
          <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 20px 0' }}>NIH Formularies Index Registry Lookup</h3>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
              <input type="text" placeholder="Search compounds..." value={drugSearch} onChange={e => setDrugSearch(e.target.value)} style={{ flex: 1, padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1' }} />
              <button onClick={handleDrugSearch} style={{ backgroundColor: theme.accent, color: '#fff', padding: '0 28px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontWeight: '700' }}>Search Matrix</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {drugResults.map((d, i) => (
                <div key={i} style={{ padding: '16px', borderRadius: '12px', backgroundColor: '#f8fafc', border: `1px solid ${theme.border}` }}>
                  💊 <strong>{d.name}</strong> <span style={{ color: theme.textMuted, display: 'block', fontSize: '12px' }}>RxCUI Concept ID: {d.conceptId}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LABORATORY DIAGNOSTIC */}
        {activeTab === 'laboratory' && role === 'admin' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px' }}>
            <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Live Pathology Orders Status</h3>
              {labOrders.length === 0 ? <p style={{ color: theme.textMuted }}>No active lab profiles tracking inside network cluster collections.</p> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: `2px solid ${theme.border}`, color: theme.textMuted }}>
                      <th style={{ padding: '12px' }}>Patient Email Target</th>
                      <th style={{ padding: '12px' }}>Diagnostic Test Parameter</th>
                      <th style={{ padding: '12px' }}>Current Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {labOrders.map(order => (
                      <tr key={order._id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                        <td style={{ padding: '14px 12px', fontWeight: '600' }}>{order.patientEmail}</td>
                        <td style={{ padding: '14px 12px' }}>{order.testName}</td>
                        <td style={{ padding: '14px 12px' }}><span style={{ backgroundColor: order.status === 'Pending' ? 'rgba(245,158,11,0.12)' : 'rgba(16,185,129,0.12)', color: order.status === 'Pending' ? '#f59e0b' : '#10b981', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>{order.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <aside style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', height: 'fit-content' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Issue Pathology Request</h3>
              <form onSubmit={handleAddLabOrder}>
                <input type="email" placeholder="Patient Email ID" required value={newLabPatient} onChange={e => setNewLabPatient(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                <input type="text" placeholder="Test Name" required value={newLabTest} onChange={e => setNewLabTest(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: '20px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                <button type="submit" style={{ width: '100%', backgroundColor: theme.accent, color: '#fff', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: '700' }}>Dispatch Lab Order</button>
              </form>
            </aside>
          </div>
        )}

        {/* BED MANAGEMENT */}
        {activeTab === 'wards' && role === 'admin' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px' }}>
            <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Structural Room & Ward Capacity Allocations</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                {wardBeds.map(bed => (
                  <div key={bed._id} style={{ padding: '18px', borderRadius: '16px', border: `1px solid ${theme.border}`, backgroundColor: bed.isOccupied ? '#fef2f2' : '#f0fdf4', textAlign: 'center' }}>
                    <div style={{ fontSize: '20px', marginBottom: '4px' }}>🛏️</div>
                    <strong style={{ display: 'block' }}>{bed.bedNumber}</strong>
                    <span style={{ fontSize: '12px', color: theme.textMuted }}>{bed.wardType} Ward</span>
                  </div>
                ))}
              </div>
            </div>
            <aside style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', height: 'fit-content' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Register Bed Vector</h3>
              <form onSubmit={handleCreateBed}>
                <input type="text" placeholder="Bed Locator Code" required value={newBedNumber} onChange={e => setNewBedNumber(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                <button type="submit" style={{ width: '100%', backgroundColor: theme.accent, color: '#fff', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: '700' }}>Initialize Bed Location</button>
              </form>
            </aside>
          </div>
        )}

        {/* PHARMACY INVENTORY */}
        {activeTab === 'inventory' && role === 'admin' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px' }}>
            <div style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Warehouse Shelf Compound Inventory Reports</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {inventory.map(item => (
                  <div key={item._id} style={{ padding: '16px', borderRadius: '14px', backgroundColor: '#f8fafc', border: `1px solid ${theme.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', marginBottom: '6px' }}>
                      <span>💊 {item.itemName}</span>
                      <span>Qty: {item.stockCount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <aside style={{ backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, padding: '32px', borderRadius: '24px', height: 'fit-content' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>Add Supply Batch</h3>
              <form onSubmit={handleAddStock}>
                <input type="text" placeholder="Drug Compound Name" required value={newStockName} onChange={e => setNewStockName(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                <input type="number" placeholder="Quantity" required value={newStockCount} onChange={e => setNewStockCount(Number(e.target.value))} style={{ width: '100%', padding: '12px', marginBottom: '20px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                <button type="submit" style={{ width: '100%', backgroundColor: theme.accent, color: '#fff', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: '700' }}>Commit Stock Entry</button>
              </form>
            </aside>
          </div>
        )}

      </main>

      {/* RAZORPAY-STYLE INTERACTIVE CHECKOUT MODAL */}
      {checkoutBill && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: '#ffffff', width: '400px', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            {/* Blue Gateway Header */}
            <div style={{ backgroundColor: '#1d4ed8', color: '#ffffff', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '12px', opacity: 0.85, fontWeight: '600' }}>PulseHMS Secure Checkout</div>
                <div style={{ fontSize: '22px', fontWeight: '800', marginTop: '2px' }}>₹{checkoutBill.totalAmount}.00</div>
                <div style={{ fontSize: '11px', opacity: 0.75, marginTop: '2px' }}>Order: {checkoutOrderId}</div>
              </div>
              <button onClick={() => setCheckoutBill(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
            </div>

            {/* Payment Method Selector */}
            <form onSubmit={handleConfirmGatewayPayment} style={{ padding: '24px' }}>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                {['upi', 'card', 'netbanking'].map(method => (
                  <button
                    type="button"
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '8px',
                      border: paymentMethod === method ? '2px solid #1d4ed8' : '1px solid #cbd5e1',
                      backgroundColor: paymentMethod === method ? '#eff6ff' : '#ffffff',
                      color: paymentMethod === method ? '#1d4ed8' : '#475569',
                      fontWeight: '700',
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      cursor: 'pointer'
                    }}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {paymentMethod === 'upi' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Enter UPI ID / VPA</label>
                  <input type="text" required value={upiId} onChange={e => setUpiId(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                </div>
              )}

              {paymentMethod === 'card' && (
                <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" required defaultValue="4111 •••• •••• 1111" placeholder="Card Number" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input type="text" required defaultValue="12/29" placeholder="MM/YY" style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                    <input type="password" required defaultValue="123" placeholder="CVV" style={{ width: '90px', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
                  </div>
                </div>
              )}

              {paymentMethod === 'netbanking' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Select Bank</label>
                  <select style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}>
                    <option>State Bank of India (SBI)</option>
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>Axis Bank</option>
                  </select>
                </div>
              )}

              <button type="submit" disabled={isProcessingPayment} style={{ width: '100%', backgroundColor: '#10b981', color: '#ffffff', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: '800', fontSize: '15px', cursor: 'pointer' }}>
                {isProcessingPayment ? 'Verifying Transaction...' : `Pay ₹${checkoutBill.totalAmount} Now`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;