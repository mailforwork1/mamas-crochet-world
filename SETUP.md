# Mama's Crochet World — Setup Guide (Supabase + Vercel / Netlify)

Is guide ko ek baar follow karna hai. Uske baad logo, banner, text, phone, WhatsApp,
email, address, social accounts, products aur orders **sab admin panel se** change honge —
code ko dobara kholne ki zarurat nahi.

## 1. Supabase project banayen
1. https://supabase.com par account banayen → **New project** (naam: `mamas-crochet-world`, ek strong database password rakhein).
2. Project tayyar hone ke baad **SQL Editor → New query** kholen.
3. Is project ki file `supabase/schema.sql` poori copy karke paste karein.
   ⚠️ **Sab se upar** `insert into public.admins ... ('mamascrochetworld@gmail.com')` mein apni
   asli admin email likh dein. Phir **Run** dabayen. (Isse tables, security rules aur image storage ban jate hain.)

## 2. Admin account banayen
1. **Authentication → Users → Add user → Create new user**.
2. Wohi email likhein jo SQL mein dali thi, ek password set karein, aur **Auto Confirm User** on rakhein.
3. **Authentication → Sign In / Providers** (ya *Settings*) mein **"Allow new users to sign up"** band (OFF) kar dein,
   taake koi aur account na bana sake.
4. **Authentication → URL Configuration**: *Site URL* mein apni website ka link likhein
   (deploy ke baad, jaise `https://mamas-crochet-world.vercel.app`). Password-reset email isi link par wapas aati hai.

## 3. Keys copy karein
**Project Settings → API** se do cheezein:
- **Project URL** → `VITE_SUPABASE_URL`
- **anon public key** → `VITE_SUPABASE_ANON_KEY`

(`service_role` key kabhi website mein ya GitHub par na rakhein.)

## 4. GitHub par push
```bash
git init
git add .
git commit -m "Mama's Crochet World"
git branch -M main
git remote add origin https://github.com/<your-username>/mamas-crochet-world.git
git push -u origin main
```
`.env` file GitHub par nahi jati (`.gitignore` mein hai) — keys sirf hosting mein dalni hain.

## 5A. Vercel par deploy
1. https://vercel.com → **Add New → Project** → apni GitHub repo import karein.
2. Framework: **Vite** (khud detect ho jata hai). Build: `npm run build`, Output: `dist`.
3. **Environment Variables** mein ye 2 add karein: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. **Deploy**.

## 5B. Netlify par deploy
1. https://app.netlify.com → **Add new site → Import from Git** → repo select karein.
2. Build command `npm run build`, Publish directory `dist` (netlify.toml mein pehle se hai).
3. **Site configuration → Environment variables** mein wohi 2 keys add karein → **Deploy**.

> Keys add karne ya badalne ke baad site ko **redeploy** karna zaruri hai.

## 6. Pehli dafa admin use karna
1. Website kholen → footer ke neeche ka chhota **·** dabayen (ya link ke aakhir mein `/#/admin` likhein).
2. Apni email + password se sign in karein.
3. **Settings** tab: logo, banner, WhatsApp number, phone, email, address, social links, text sab bharein.
4. Upar **● Publish changes** dabayen — pehli dafa ye poora catalog Supabase mein save kar deta hai.
   Ab har change ke baad bas **Publish changes** dabana hota hai.

## Orders kaise kaam karte hain
- Customer basket → **Checkout** → details bhar ke **Order on WhatsApp** dabata hai.
- Aap ke WhatsApp number par poora order message khul jata hai (items, total, naam, phone, address).
- Isi order ki ek copy **Admin → Orders** mein bhi save hoti hai (status: New / Confirmed / Shipped…).

## Local par chalana (optional)
```bash
cp .env.example .env     # phir .env mein apni 2 keys likhein
npm install
npm run dev
```

## Kuch masle?
- **"Admin is not connected yet"** → hosting mein keys nahi lagi ya redeploy nahi hua.
- **Sign in ho jata hai magar "No admin access"** → email `admins` table (SQL) mein nahi hai.
- **Image upload fail** → `schema.sql` poori run nahi hui (storage bucket `media` nahi bana).
- **Publish par error** → dobara sign in karein; ya SQL dobara run karein.
