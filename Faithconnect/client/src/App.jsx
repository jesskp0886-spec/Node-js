import { useEffect } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { api } from './lib/api';
import { setAuth, clear } from './store/authSlice';
import Ambient from './components/Ambient';
import ScrollTop from './components/ScrollTop';
import Landing from './pages/Landing';
import Home from './pages/Home';
import Ceremony from './pages/Ceremony';
import FaithPage from './pages/FaithPage';
import { Login, Register, Forgot, Reset } from './pages/Auth';
import MyBookings from './pages/MyBookings';
import ProviderDashboard from './pages/ProviderDashboard';
import AdminDashboard from './pages/AdminDashboard';

function Guard({ roles, children }) {
  const { user, ready } = useSelector((s) => s.auth);
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  return roles.includes(user.role) ? children : <Navigate to="/" replace />;
}

export default function App() {
  const d = useDispatch(), nav = useNavigate();
  const { user } = useSelector((s) => s.auth);
  useEffect(() => { api.post('/auth/refresh-token').then((r) => d(setAuth(r.data))).catch(() => d(clear())); }, [d]);
  const logout = async () => { await api.post('/auth/logout'); d(clear()); nav('/'); };
  const home = { user: '/bookings', provider: '/provider', admin: '/admin' }[user?.role];

  return (
    <>
      <Ambient />
      <ScrollTop />
      <header className="site-header border-b border-line">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink"><svg viewBox="0 0 100 100" className="h-7 w-7" aria-hidden="true"><path d="M12 60 Q50 98 88 60Z" fill="#B7791F" /><path className="logo-flame" d="M50 10 Q66 32 50 52 Q34 32 50 10Z" fill="#E8A317" /></svg>FaithConnect</Link>
          <div className="hidden items-center gap-5 text-sm font-medium md:flex">
            <Link to="/">Home</Link><Link to="/#about">About</Link><Link to="/#services">Services</Link><Link to="/#reviews">Reviews</Link><Link to="/#blog">Blog</Link><Link to="/#contact">Contact</Link><Link to="/browse" className="underline">Find officiants</Link>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {user ? (<><Link to={home}>{user.role === 'user' ? 'My bookings' : 'Dashboard'}</Link><button onClick={logout} className="btn-ghost">Log out</button></>)
              : (<><Link to="/login">Log in</Link><Link to="/register" className="btn">Create account</Link></>)}
          </div>
        </nav>
        <div className="mx-auto flex max-w-6xl gap-4 overflow-x-auto px-4 pb-2 text-sm md:hidden">
          <Link to="/">Home</Link><Link to="/#about">About</Link><Link to="/#services">Services</Link><Link to="/#reviews">Reviews</Link><Link to="/#blog">Blog</Link><Link to="/#contact">Contact</Link><Link to="/browse">Find officiants</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/browse" element={<Home />} />
          <Route path="/faith/:slug" element={<FaithPage />} />
          <Route path="/ceremonies/:id" element={<Ceremony />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="/reset-password" element={<Reset />} />
          <Route path="/bookings" element={<Guard roles={['user']}><MyBookings /></Guard>} />
          <Route path="/provider" element={<Guard roles={['provider']}><ProviderDashboard /></Guard>} />
          <Route path="/admin" element={<Guard roles={['admin']}><AdminDashboard /></Guard>} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer className="mt-12 border-t border-line site-header">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><p className="font-serif text-xl font-semibold">FaithConnect</p><p className="mt-2 opacity-80">Verified officiants for every tradition, language and city.</p></div>
          <div><p className="font-medium">Explore</p><ul className="mt-2 space-y-1"><li><Link to="/#about">About</Link></li><li><Link to="/#services">Services</Link></li><li><Link to="/#reviews">Reviews</Link></li><li><Link to="/#blog">Blog</Link></li></ul></div>
          <div><p className="font-medium">Traditions</p><ul className="mt-2 space-y-1"><li><Link to="/faith/hinduism">Hinduism</Link></li><li><Link to="/faith/islam">Islam</Link></li><li><Link to="/faith/christianity">Christianity</Link></li><li><Link to="/faith/sikhism">Sikhism</Link></li></ul></div>
          <div><p className="font-medium">Contact</p><ul className="mt-2 space-y-1"><li>hello@faithconnect.demo</li><li>+91 98765 43210</li><li><Link to="/#contact">Send a message</Link></li></ul></div>
        </div>
        <p className="border-t border-line py-3 text-center text-xs opacity-70">© {new Date().getFullYear()} FaithConnect. Demo project: payments are simulated.</p>
      </footer>
    </>
  );
}
