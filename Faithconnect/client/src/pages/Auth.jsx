import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { api, errMsg } from '../lib/api';
import { setAuth } from '../store/authSlice';

function AuthForm({ mode }) {
  const [f, setF] = useState({ role: 'user' }), [err, setErr] = useState(''), d = useDispatch(), nav = useNavigate();
  const reg = mode === 'register';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const { data } = await api.post(`/auth/${mode}`, f);
      d(setAuth(data)); nav({ user: '/', provider: '/provider', admin: '/admin' }[data.user.role]);
    } catch (x) { setErr(errMsg(x)); }
  };
  return (
    <form onSubmit={submit} className="panel mx-auto max-w-sm space-y-3">
      <h1 className="font-serif text-2xl">{reg ? 'Create your account' : 'Welcome back'}</h1>
      {reg && <input className="field" placeholder="Full name" required onChange={set('name')} />}
      <input className="field" type="email" placeholder="Email" required onChange={set('email')} />
      {reg && <input className="field" placeholder="Phone" onChange={set('phone')} />}
      <input className="field" type="password" placeholder="Password (8+ characters)" minLength={8} required onChange={set('password')} />
      {reg && (<select className="field" onChange={set('role')}><option value="user">I'm booking a ceremony</option><option value="provider">I'm a priest, imam, pastor, granthi or ritual specialist</option></select>)}
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn w-full">{reg ? 'Create account' : 'Log in'}</button>
      {!reg && <p className="text-sm"><Link className="underline" to="/forgot-password">Forgot password?</Link></p>}
      <p className="text-sm">{reg ? <>Have an account? <Link className="underline" to="/login">Log in</Link></> : <>New here? <Link className="underline" to="/register">Create an account</Link></>}</p>
    </form>
  );
}
export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;

export function Forgot() {
  const [email, setEmail] = useState(''), [msg, setMsg] = useState('');
  const go = async (e) => { e.preventDefault(); try { setMsg((await api.post('/auth/forgot-password', { email })).data.message + '. In this local build the link is printed in the server terminal.'); } catch (x) { setMsg(errMsg(x)); } };
  return (<form onSubmit={go} className="panel mx-auto max-w-sm space-y-3"><h1 className="font-serif text-2xl">Reset your password</h1>
    <input className="field" type="email" required placeholder="Email" onChange={(e) => setEmail(e.target.value)} /><button className="btn w-full">Send reset link</button>{msg && <p role="status" className="text-sm">{msg}</p>}</form>);
}
export function Reset() {
  const [q] = useSearchParams(), nav = useNavigate(), [pw, setPw] = useState(''), [msg, setMsg] = useState('');
  const go = async (e) => { e.preventDefault(); try { await api.post('/auth/reset-password', { token: q.get('token'), password: pw }); nav('/login'); } catch (x) { setMsg(errMsg(x)); } };
  return (<form onSubmit={go} className="panel mx-auto max-w-sm space-y-3"><h1 className="font-serif text-2xl">Choose a new password</h1>
    <input className="field" type="password" minLength={8} required placeholder="New password (8+ characters)" onChange={(e) => setPw(e.target.value)} /><button className="btn w-full">Save password</button>{msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}</form>);
}
