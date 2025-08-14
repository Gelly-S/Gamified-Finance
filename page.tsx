'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabaseClient';
import { motion } from 'framer-motion';
import { PiggyBank, Trophy, Gift, Swords, Target, Coins } from 'lucide-react';

type Goal = { id: string; user_id: string; name: string; target: number; saved: number; emoji: string; };
type Tx = { id: string; user_id: string; goal_id: string; amount: number; at: string; };

export default function Home() {
  const supabase = createClient();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [coins, setCoins] = useState<number>(0);
  const [displayName, setDisplayName] = useState<string>('เพื่อนออมเงิน');

  // auth init
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);
      if (session) {
        await loadData();
      }
      supabase.auth.onAuthStateChange(async (_event, s) => {
        setSession(s);
        if (s) await loadData();
      });
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signInDemo() {
    // Magic link demo: prompt for email
    const email = window.prompt('อีเมลสำหรับรับ Magic Link เข้าระบบ:') || '';
    if (!email) return;
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) alert(error.message);
    else alert('ส่งลิงก์เข้าอีเมลแล้ว! เปิดจากอีเมลเพื่อล็อกอิน');
  }

  async function signOut() {
    await supabase.auth.signOut();
    setGoals([]); setTxs([]); setCoins(0);
  }

  async function loadData() {
    const { data: g } = await supabase.from('goals').select('*').order('created_at', { ascending: false });
    setGoals(g || []);
    const { data: t } = await supabase.from('transactions').select('*').order('at', { ascending: false }).limit(50);
    setTxs(t || []);
    const { data: p } = await supabase.from('profiles').select('display_name, coins').single();
    if (p) { setCoins(p.coins ?? 0); setDisplayName(p.display_name || 'เพื่อนออมเงิน'); }
  }

  async function addGoal(name: string, target: number, emoji: string) {
    if (!name || !target) return;
    const { data, error } = await supabase.from('goals').insert({ name, target, saved: 0, emoji }).select().single();
    if (error) return alert(error.message);
    setGoals((x) => [data as Goal, ...x]);
  }

  async function removeGoal(id: string) {
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) return alert(error.message);
    setGoals((x) => x.filter(g => g.id !== id));
  }

  async function addSaving(goalId: string, amount: number) {
    if (!amount || amount <= 0) return;
    const { error: e1 } = await supabase.from('transactions').insert({ goal_id: goalId, amount });
    if (e1) return alert(e1.message);
    const { error: e2 } = await supabase.rpc('add_saving_and_reward', { p_goal_id: goalId, p_amount: amount });
    if (e2) return alert(e2.message);
    await loadData();
  }

  async function saveDisplayName() {
    const { error } = await supabase.from('profiles').update({ display_name: displayName }).eq('id', session.user.id);
    if (error) alert(error.message);
  }

  const totalSaved = useMemo(() => txs.reduce((s, r) => s + (r.amount || 0), 0), [txs]);
  const level = useMemo(() => 1 + Math.floor((coins || 0) / 100), [coins]);

  if (loading) return <div>กำลังโหลด…</div>;

  if (!session) {
    return (
      <div className="grid gap-6">
        <div className="card">
          <h1 className="text-3xl font-bold">Gamified Finance</h1>
          <p className="opacity-70">ออมเงินให้เหมือนเล่นเกม — เป้าหมาย เหรียญ เลเวล และรางวัล</p>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <button className="btn" onClick={signInDemo}>เข้าสู่ระบบด้วย Magic Link</button>
          </div>
        </div>
        <div className="card">
          <h2 className="text-xl font-semibold">เดโมทำงานอย่างไร?</h2>
          <ul className="opacity-80" style={{ lineHeight: 1.8 }}>
            <li>• ใช้ Supabase Auth (อีเมล Magic Link)</li>
            <li>• จัดเก็บเป้าหมาย/รายการออม/เหรียญในฐานข้อมูล</li>
            <li>• กติกาเหรียญ: ได้เหรียญ ≈ 5% ของจำนวนที่ออม (สูงสุด 50) + โบนัสเมื่อทำเป้าหมายสำเร็จ</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '.75rem', alignItems: 'center' }}>
          <motion.div initial={{ rotate: -8, scale: .9 }} animate={{ rotate: 0, scale: 1 }} className="badge">✨</motion.div>
          <div>
            <div className="text-2xl font-bold">สวัสดี {displayName}</div>
            <div className="opacity-60 text-sm">ออมเงินให้สนุก เห็นผลเป็นรูปธรรม</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          <span className="badge" title="coins"><Coins size={16} style={{ marginRight: 4 }} /> {coins}</span>
          <span className="badge">Lv.{level}</span>
          <button className="btn secondary" onClick={signOut}>ออกจากระบบ</button>
        </div>
      </div>

      {/* Profile edit */}
      <div className="card" style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
        <span>ชื่อที่แสดง</span>
        <input className="input" style={{ maxWidth: 260 }} value={displayName} onChange={e => setDisplayName(e.target.value)} />
        <button className="btn" onClick={saveDisplayName}>บันทึก</button>
      </div>

      {/* Goals + Transactions */}
      <div className="grid grid-2">
        <div className="grid">
          <AddGoal onAdd={addGoal} />
          {goals.map(g => <GoalCard key={g.id} g={g} onRemove={removeGoal} onAddSaving={addSaving} />)}
        </div>
        <div className="grid">
          <Transactions txs={txs} goals={goals} />
          <Summary totalSaved={totalSaved} coins={coins} />
        </div>
      </div>
    </div>
  );
}

function AddGoal({ onAdd }: { onAdd: (name: string, target: number, emoji: string) => void }) {
  const [name, setName] = useState('');
  const [target, setTarget] = useState<number>(0);
  const [emoji, setEmoji] = useState('🎯');
  return (
    <div className="card">
      <h3 className="text-lg font-semibold">สร้างเป้าหมายใหม่</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 120px 120px', gap: '.5rem', marginTop: '.5rem' }}>
        <input className="input" placeholder="ชื่อเป้าหมาย" value={name} onChange={e => setName(e.target.value)} />
        <input className="input" placeholder="เป้าหมาย (บาท)" type="number" value={target||''} onChange={e => setTarget(parseInt(e.target.value||'0'))} />
        <input className="input" placeholder="อีโมจิ" value={emoji} onChange={e => setEmoji(e.target.value)} />
        <button className="btn" onClick={() => { if (name && target>0) { onAdd(name, target, emoji); setName(''); setTarget(0); setEmoji('🎯'); }}}>เพิ่มเป้าหมาย</button>
      </div>
    </div>
  );
}

function GoalCard({ g, onRemove, onAddSaving }: { g: any, onRemove: (id: string)=>void, onAddSaving: (goalId: string, amount: number)=>void }) {
  const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
  const [amt, setAmt] = useState<number>(0);
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h4 className="text-lg font-semibold">{g.emoji} {g.name}</h4>
        <button className="btn secondary" onClick={() => onRemove(g.id)}>ลบ</button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '.5rem' }}>
        <div>สะสม {g.saved.toLocaleString()} / {g.target.toLocaleString()} บาท</div>
        <div className="badge"><Trophy size={14} style={{ marginRight: 4 }} /> {pct}%</div>
      </div>
      <div className="progress" style={{ marginTop: '.5rem' }}><div style={{ width: pct+'%' }} /></div>
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '.5rem' }}>
        <input className="input" type="number" placeholder="จำนวนเงิน" value={amt||''} onChange={e=>setAmt(parseInt(e.target.value||'0'))} />
        <button className="btn" onClick={() => { if (amt>0) onAddSaving(g.id, amt); setAmt(0); }}>เพิ่ม</button>
      </div>
      <div style={{ fontSize: '.85rem', opacity: .7, marginTop: '.25rem' }}>ออมทุกครั้งได้ coins ≈ 5% (สูงสุด 50)</div>
    </div>
  );
}

function Transactions({ txs, goals }: { txs: any[], goals: any[] }) {
  const nameOf = (id:string) => goals.find(g=>g.id===id)?.name || 'Goal';
  const emojiOf = (id:string) => goals.find(g=>g.id===id)?.emoji || '🎯';
  return (
    <div className="card">
      <h3 className="text-lg font-semibold"><PiggyBank size={18} style={{ marginRight: 6 }} /> ประวัติการออม</h3>
      {txs.length===0 ? <div className="opacity-70 text-sm">ยังไม่มีรายการ</div> :
        <div style={{ display: 'grid', gap: '.5rem', maxHeight: 360, overflow: 'auto' }}>
          {txs.map(r => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', background: '#f8fafc', padding: '.5rem .75rem', borderRadius: '.75rem' }}>
              <div> {emojiOf(r.goal_id)} {nameOf(r.goal_id)} </div>
              <div className="opacity-80">+{r.amount.toLocaleString()} • {new Date(r.at).toLocaleDateString()}</div>
            </div>
          ))}
        </div>
      }
    </div>
  );
}

function Summary({ totalSaved, coins }: { totalSaved: number, coins: number }) {
  const level = 1 + Math.floor((coins || 0) / 100);
  return (
    <div className="card">
      <h3 className="text-lg font-semibold"><Trophy size={18} style={{ marginRight: 6 }} /> สรุป</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem', marginTop: '.5rem' }}>
        <div className="badge">ยอดออมสะสม ฿{totalSaved.toLocaleString()}</div>
        <div className="badge">เลเวล {level}</div>
      </div>
      <div style={{ fontSize: '.85rem', opacity: .7, marginTop: '.5rem' }}>ทำเป้าหมายสำเร็จจะได้โบนัสและรางวัล</div>
    </div>
  );
}
