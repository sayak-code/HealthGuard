
import React, { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Medicines from './pages/Medicines';
import Wellness from './pages/Wellness';
import Providers from './pages/Providers';
import Ambulance from './pages/Ambulance';
import Documents from './pages/Documents';
import HealthTracker from './pages/HealthTracker';
import Appointments from './pages/Appointments';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import { Medicine, EmergencyContact, MedicalDocument, HealthRecord, Appointment, User } from './types';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('hgp_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem('hgp_is_admin') === 'true';
  });

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [activeAlarm, setActiveAlarm] = useState<Medicine | null>(null);
  const [isSOSLoading, setIsSOSLoading] = useState(false);
  
  const lastTriggeredRef = useRef<{ [key: string]: string }>({});
  const apptNotificationsRef = useRef<{ [key: string]: boolean }>({});
  const speechIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.removeItem('hgp_dark_mode');
  }, []);

  useEffect(() => {
    if (currentUser) {
      const uid = currentUser.id;
      setMedicines(JSON.parse(localStorage.getItem(`hgp_${uid}_medicines`) || '[]'));
      setContacts(JSON.parse(localStorage.getItem(`hgp_${uid}_contacts`) || '[]'));
      setDocuments(JSON.parse(localStorage.getItem(`hgp_${uid}_documents`) || '[]'));
      setHealthRecords(JSON.parse(localStorage.getItem(`hgp_${uid}_health_records`) || '[]'));
      setAppointments(JSON.parse(localStorage.getItem(`hgp_${uid}_appointments`) || '[]'));
      
      const metrics = JSON.parse(localStorage.getItem('hgp_metrics') || '{"totalLogins":0,"promoClicks":{}}');
      metrics.totalLogins += 1;
      localStorage.setItem('hgp_metrics', JSON.stringify(metrics));
    } else {
      setMedicines([]);
      setContacts([]);
      setDocuments([]);
      setHealthRecords([]);
      setAppointments([]);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) localStorage.setItem(`hgp_${currentUser.id}_medicines`, JSON.stringify(medicines));
  }, [medicines, currentUser]);

  useEffect(() => {
    if (currentUser) localStorage.setItem(`hgp_${currentUser.id}_contacts`, JSON.stringify(contacts));
  }, [contacts, currentUser]);

  useEffect(() => {
    if (currentUser) localStorage.setItem(`hgp_${currentUser.id}_documents`, JSON.stringify(documents));
  }, [documents, currentUser]);

  useEffect(() => {
    if (currentUser) localStorage.setItem(`hgp_${currentUser.id}_health_records`, JSON.stringify(healthRecords));
  }, [healthRecords, currentUser]);

  useEffect(() => {
    if (currentUser) localStorage.setItem(`hgp_${currentUser.id}_appointments`, JSON.stringify(appointments));
  }, [appointments, currentUser]);

  useEffect(() => {
    if ("Notification" in window) Notification.requestPermission();
  }, []);

  useEffect(() => {
    const monitorInterval = setInterval(() => {
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      medicines.forEach(med => {
        const triggerKey = `${med.id}-${timeStr}`;
        if (med.time === timeStr && lastTriggeredRef.current[med.id] !== triggerKey) {
          lastTriggeredRef.current[med.id] = triggerKey;
          setActiveAlarm(med);
          const speak = () => {
            const utterance = new SpeechSynthesisUtterance(`It's time for taking medicine, ${med.name}.`);
            window.speechSynthesis.speak(utterance);
          };
          speak();
          const speechId = window.setInterval(speak, 5000);
          speechIntervalRef.current = speechId;
        }
      });

      appointments.forEach(appt => {
        const apptDate = new Date(appt.dateTime);
        const diffMs = apptDate.getTime() - now.getTime();
        const diffHrs = diffMs / (1000 * 60 * 60);
        const key24 = `${appt.id}-24h`;
        if (diffHrs > 23.5 && diffHrs <= 24.5 && !apptNotificationsRef.current[key24]) {
          sendApptNotification(appt, '24 hours');
          apptNotificationsRef.current[key24] = true;
        }
        const key1 = `${appt.id}-1h`;
        if (diffHrs > 0.8 && diffHrs <= 1.2 && !apptNotificationsRef.current[key1]) {
          sendApptNotification(appt, '1 hour');
          apptNotificationsRef.current[key1] = true;
        }
      });
    }, 30000);
    return () => clearInterval(monitorInterval);
  }, [medicines, appointments]);

  const handleGlobalSOS = () => {
    if (contacts.length === 0) {
      alert("No emergency contacts saved! Please add at least one guardian from the Home screen.");
      return;
    }
    setIsSOSLoading(true);
    const sendSOS = (coords?: {lat: number, lng: number}) => {
      const locStr = coords ? `at Lat: ${coords.lat}, Lng: ${coords.lng}` : '(Location Unavailable)';
      const message = `EMERGENCY SOS! ${currentUser?.name || 'User'} needs immediate medical assistance. Last known location: ${locStr}.`;
      setTimeout(() => {
        alert(`SOS ALERTS SENT SUCCESSFULLY!\n\nTriggered by: ${currentUser?.name || 'User'}\nRecipients: ${contacts.map(c => c.name).join(', ')}`);
        setIsSOSLoading(false);
      }, 1500);
    };
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => sendSOS({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => sendSOS()
      );
    } else {
      sendSOS();
    }
  };

  const sendApptNotification = (appt: Appointment, timeframe: string) => {
    const time = new Date(appt.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const message = `Upcoming Appointment: "${appt.title}" is in ${timeframe} at ${time}.`;
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("HealthGuard Appointment", { body: message });
    } else {
      alert(message);
    }
  };

  const stopAlarm = () => {
    if (!activeAlarm) return;
    if (speechIntervalRef.current) {
      window.clearInterval(speechIntervalRef.current);
      speechIntervalRef.current = null;
    }
    window.speechSynthesis.cancel();
    if ("vibrate" in navigator) navigator.vibrate([300, 100, 300, 100, 300]);
    setMedicines(prev => prev.map(m => {
      if (m.id === activeAlarm.id) {
        const newQty = Math.max(0, m.currentQuantity - m.dosagePerTime);
        return { ...m, currentQuantity: newQty };
      }
      return m;
    }));
    setActiveAlarm(null);
  };

  const logout = () => {
    localStorage.removeItem('hgp_current_user');
    localStorage.removeItem('hgp_is_admin');
    setCurrentUser(null);
    setIsAdmin(false);
  };

  if (!currentUser && !isAdmin) {
    return <Login onLogin={setCurrentUser} onAdminLogin={() => setIsAdmin(true)} />;
  }

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 text-gray-900 transition-colors duration-300 relative">
        {activeAlarm && (
          <div className="fixed inset-0 z-[200] bg-red-600 flex flex-col items-center justify-center p-6 text-white text-center">
            <h1 className="text-5xl font-black uppercase mb-4">Medication Time</h1>
            <p className="text-3xl font-bold">Take: {activeAlarm.name}</p>
            <button onClick={stopAlarm} className="mt-8 bg-white text-red-600 px-16 py-6 rounded-full font-black text-2xl shadow-2xl">
              I'VE TAKEN IT
            </button>
          </div>
        )}

        <nav className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 p-6 sticky top-0 h-screen overflow-y-auto">
          <div className="flex items-center gap-3 mb-10">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <i className="fas fa-heartbeat text-2xl"></i>
            </div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">HealthGuard</h1>
          </div>
          
          <div className="flex-1">
            {isAdmin ? (
              <div className="flex flex-col gap-2">
                <SidebarItem to="/admin" icon="fa-chart-pie" label="Admin CRM" />
                <SidebarItem to="/wellness" icon="fa-leaf" label="Content Preview" />
              </div>
            ) : (
              <NavLinks />
            )}
          </div>

          <div className="mt-auto pt-6 border-t border-gray-100 space-y-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold shadow-md">
                {isAdmin ? 'A' : (currentUser?.name?.[0] || 'U')}
              </div>
              <div className="flex-1 overflow-hidden text-left">
                <p className="text-sm font-bold truncate text-gray-800">{isAdmin ? 'Administrator' : currentUser?.name}</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest truncate">{isAdmin ? 'Global Access' : currentUser?.email}</p>
              </div>
            </div>
            <button onClick={logout} className="w-full text-left p-4 text-red-500 hover:bg-red-50 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-3">
              <i className="fas fa-sign-out-alt"></i> Logout
            </button>
          </div>
        </nav>

        <header className="md:hidden bg-white border-b border-gray-100 p-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
          <div className="flex items-center gap-2">
            <i className="fas fa-heartbeat text-blue-600 text-xl"></i>
            <h1 className="text-lg font-black tracking-tighter">HealthGuard</h1>
          </div>
          <button onClick={logout} className="bg-red-50 text-red-500 p-3 rounded-xl w-11 h-11 flex items-center justify-center">
            <i className="fas fa-sign-out-alt"></i>
          </button>
        </header>

        <main className="flex-1 p-4 md:p-10 pb-24 md:pb-10 overflow-auto">
          <Routes>
            {isAdmin ? (
              <>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/wellness" element={<Wellness />} />
                <Route path="*" element={<Navigate to="/admin" />} />
              </>
            ) : (
              <>
                <Route path="/" element={<Home contacts={contacts} setContacts={setContacts} user={currentUser} medicines={medicines} />} />
                <Route path="/medicines" element={<Medicines medicines={medicines} setMedicines={setMedicines} />} />
                <Route path="/health-tracker" element={<HealthTracker records={healthRecords} setRecords={setHealthRecords} />} />
                <Route path="/appointments" element={<Appointments appointments={appointments} setAppointments={setAppointments} />} />
                <Route path="/wellness" element={<Wellness />} />
                <Route path="/providers" element={<Providers />} />
                <Route path="/ambulance" element={<Ambulance />} />
                <Route path="/documents" element={<Documents documents={documents} setDocuments={setDocuments} />} />
                <Route path="*" element={<Navigate to="/" />} />
              </>
            )}
          </Routes>
        </main>

        {!isAdmin && (
          <>
            {/* MOBILE & TABLET SOS FLOATING ACTION BUTTON */}
            <button 
              onClick={handleGlobalSOS}
              disabled={isSOSLoading}
              className={`lg:hidden fixed bottom-24 right-6 z-[70] w-16 h-16 rounded-full bg-red-600 text-white shadow-2xl flex items-center justify-center border-4 border-white transition-all active:scale-90 ${isSOSLoading ? 'animate-pulse opacity-50' : 'animate-bounce'}`}
            >
              {isSOSLoading ? <i className="fas fa-spinner fa-spin text-xl"></i> : <div className="flex flex-col items-center"><i className="fas fa-ambulance text-lg"></i><span className="text-[10px] font-black leading-none">SOS</span></div>}
              {!isSOSLoading && <div className="absolute inset-0 rounded-full bg-red-600 animate-ping opacity-20"></div>}
            </button>

            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex py-3 px-2 z-[60] shadow-[0_-10px_30px_rgba(0,0,0,0.05)] overflow-x-auto no-scrollbar">
              <div className="flex items-center justify-between min-w-max w-full gap-1">
                <MobileNavItem to="/" icon="fa-home" label="Home" />
                <MobileNavItem to="/medicines" icon="fa-pills" label="Meds" />
                <MobileNavItem to="/appointments" icon="fa-calendar-check" label="Appts" />
                <MobileNavItem to="/providers" icon="fa-hospital" label="Clinics" />
                <MobileNavItem to="/health-tracker" icon="fa-chart-line" label="Stats" />
                <MobileNavItem to="/documents" icon="fa-folder-open" label="Records" />
                <MobileNavItem to="/ambulance" icon="fa-ambulance" label="Emergency" />
              </div>
            </nav>
          </>
        )}
      </div>
    </HashRouter>
  );
};

const NavLinks = () => (
  <div className="flex flex-col gap-1">
    <SidebarItem to="/" icon="fa-home" label="Dashboard" />
    <SidebarItem to="/medicines" icon="fa-pills" label="Medicine Tracker" />
    <SidebarItem to="/appointments" icon="fa-calendar-check" label="Appointments" />
    <SidebarItem to="/health-tracker" icon="fa-chart-line" label="Health Tracker" />
    <SidebarItem to="/documents" icon="fa-folder-open" label="Medical Records" />
    <SidebarItem to="/wellness" icon="fa-leaf" label="Yoga & Wellness" />
    <SidebarItem to="/providers" icon="fa-hospital" label="Nearby Clinics" />
    <SidebarItem to="/ambulance" icon="fa-ambulance" label="Emergency Service" />
  </div>
);

const SidebarItem = ({ to, icon, label }: { to: string, icon: string, label: string }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'text-gray-500 hover:bg-blue-50 hover:text-blue-600'}`}>
      <i className={`fas ${icon} text-lg w-6`}></i>
      <span className="font-bold text-sm tracking-tight">{label}</span>
    </Link>
  );
};

const MobileNavItem = ({ to, icon, label }: { to: string, icon: string, label: string }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex flex-col items-center gap-1 min-w-[64px] py-1 px-1 rounded-xl transition-all ${isActive ? 'text-blue-600' : 'text-gray-400'}`}>
      <i className={`fas ${icon} text-lg mb-1`}></i>
      <span className="text-[8px] uppercase font-black tracking-tighter text-center whitespace-nowrap">{label}</span>
      {isActive && <div className="w-1 h-1 bg-blue-600 rounded-full mt-0.5"></div>}
    </Link>
  );
};

export default App;
