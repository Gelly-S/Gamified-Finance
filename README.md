
# Gamified Finance — Next.js + Supabase (Deploy to Vercel)

เว็บแอปออมเงินแบบเล่นเกม — เป้าหมาย, เหรียญ, เลเวล, และรางวัล  
Stack: Next.js 14 (App Router) + Supabase Auth/DB + Vercel

## 1) สร้าง Supabase Project
1. ไปที่ https://supabase.com → สร้าง Project
2. คัดลอก `Project URL` และ `Anon public key` (Admin → Project Settings → API)
3. เปิด `SQL Editor` แล้วรันไฟล์ [`supabase/schema.sql`](./supabase/schema.sql)

## 2) ตั้งค่า Environment Variables
ใน Vercel (หรือ `.env.local` เมื่อลองรันเครื่องตัวเอง):
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
# (ถ้าจะทำ server actions ฝั่ง admin) SUPABASE_SERVICE_ROLE_KEY=...
```

## 3) Deploy to Vercel
### วิธี A: อัปโหลดซิปนี้ตรง ๆ
- Vercel → New Project → Import → เลือกโฟลเดอร์/อัปโหลดซิป
- ใส่ค่า ENV ตามข้อ 2 → Deploy

### วิธี B: ใช้ Git + ปุ่ม Deploy
1. สร้าง GitHub repo แล้วอัปโหลดไฟล์ทั้งโปรเจกต์
2. กดปุ่ม (เมื่ออยู่ใน README บน GitHub):
   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=YOUR_REPO_URL&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY)

## 4) ทดลองใช้งาน
- เปิดเว็บ → กด "เข้าสู่ระบบด้วย Magic Link" → ใส่อีเมล → เปิดลิงก์จากอีเมล
- เพิ่มเป้าหมาย, บันทึกการออม, เหรียญจะเพิ่มอัตโนมัติ (≈5% capped 50) และโบนัสเมื่อทำสำเร็จ

## หมายเหตุด้านความปลอดภัย
- ตารางเปิด RLS แล้ว และนโยบายกำหนดให้เห็น/แก้ไขได้เฉพาะข้อมูลของตนเอง
- ฝั่ง client ใช้เฉพาะ `anon key`; อย่าใส่ service role key ใน client
