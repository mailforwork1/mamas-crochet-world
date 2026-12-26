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

**Teesri cheez (SEO ke liye zaroori):** `VITE_SITE_URL` = aap ki website ka asli address, jaise `https://www.mamascrochetworld.pk`
(bina last `/` ke). Isse Google ke liye sitemap aur canonical links banti hain. Custom domain lagayen to yahan wahi likhein.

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
3. **Environment Variables** mein ye 3 add karein: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`.
4. **Deploy**.

## 5B. Netlify par deploy
1. https://app.netlify.com → **Add new site → Import from Git** → repo select karein.
2. Build command `npm run build`, Publish directory `dist` (netlify.toml mein pehle se hai).
3. **Site configuration → Environment variables** mein wohi 3 values add karein → **Deploy**.

> Keys add karne ya badalne ke baad site ko **redeploy** karna zaruri hai.

## 6. Pehli dafa admin use karna
1. Website kholen → footer ke neeche ka chhota **·** dabayen (ya link ke aakhir mein `/admin` likhein).
2. Apni email + password se sign in karein.
3. **Settings** tab: logo, banner, WhatsApp number, phone, email, address, social links, text sab bharein.
4. Upar **● Publish changes** dabayen — pehli dafa ye poora catalog Supabase mein save kar deta hai.
   Ab har change ke baad bas **Publish changes** dabana hota hai.

## Link preview (WhatsApp / Facebook par link bhejne par)
- Jab aap website ka link kisi ko WhatsApp, Facebook ya Instagram par bhejte hain to saath mein **banner ki photo** nazar aati hai
  (1200×630 ki share-image). Ye image **har Publish par khud Settings ke "Banner photo" se ban jati hai** (Supabase `media/og/share.jpg`).
- Pehli dafa deploy ke baad **ek baar Publish** zaroor karein, ya Settings → *Link preview* mein
  **"Update link preview picture now"** dabayen — warna link ke saath photo nahi aayegi.
- WhatsApp purani preview kuch der yaad rakhta hai. Banner badalne ke baad naye link par foran na dikhe to
  https://developers.facebook.com/tools/debug mein apna link daal kar **Scrape Again** dabayen.
- Preview ka **title aur chhoti description** `index.html` mein hai (`og:title`, `og:description`) — wahan se apni marzi se badal sakte hain.
- Browser tab ka chhota icon (favicon) aur phone ka "Add to Home Screen" icon ab **background ke saath** hain.

## Website tez rakhne ke liye
- Saari photos WebP mein chhoti kar di gayi hain (poora `public` folder 8.8 MB se 4 MB).
- Admin se jo bhi photo upload karein wo khud chhoti + WebP ban kar upload hoti hai
  (logo ≈ 500px, banner ≈ 1600px, products ≈ 1100px) aur browser use 1 saal tak yaad rakhta hai.
- Admin panel sirf aap ke liye alag file mein hai, customers ko download nahi hota.
- Tip: product ki photo upload karne se pehle zyada bari (5 MB+) photo na dein; 1000–1500px kaafi hai.

## Naye social links (jaise Snapchat, Daraz, Google Maps)
Admin → Settings → **More social links & icons** → **+ Add a link** → naam, link aur apna chhota icon upload karein → Publish.
Ye icons footer mein baqi icons ke saath aate hain.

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


## SEO — Google par upar aane ke liye (SEO.md bhi dekhein)
- Website ab har product aur category ka **apna asli link** banati hai (jaise `/product/panda-pouch`, `/category/keychains`),
  har page ka apna title, description, WhatsApp/Facebook preview, Google rich-result data (price, availability) aur `sitemap.xml`.
- Deploy ke baad **Google Search Console** (search.google.com/search-console) mein apni website add karein aur
  **Sitemaps → `sitemap.xml`** submit karein. Ye sab se zaroori qadam hai.
- Admin mein naye products add karne ke baad Vercel/Netlify mein **Redeploy** karein, taake un ke SEO pages aur sitemap ban jayen
  (Redeploy ke waqt website aap ka *Publish* kiya hua catalog khud parh leti hai).


## Update SQL (agar site pehle se chal rahi hai) — ek baar zaroor chalayen
Naye features (customer reviews + link-preview picture ki permission) ke liye:
1. Supabase → **SQL Editor → New query**.
2. Zip ki file `supabase/update-2.sql` poori copy karke paste karein → **Run**.
(Sirf nayi site banate waqt `schema.sql` mein ye sab pehle se shamil hai.)

## Naye admin features
- **Reviews tab:** customers product page par "Write a review" se review bhejte hain. Review pehle *waiting* mein aata hai;
  aap **Approve** karein to public hota hai (Google ko bhi sirf asli approved reviews dikhte hain). Spam ke liye Hide/Delete.
- **Categories tab:** **+ Add category**, category delete, aur har category ke andar **sub-categories** add / rename / delete.
- **Settings → Contact:** *Google Maps link* se footer mein **Get directions** button aata hai. Chahein to *Embed a map* wala link
  bhi daal dein, tab footer mein chhota map nazar aata hai.
- **Settings → Your own icons:** WhatsApp, phone, email (Gmail logo), maps aur social buttons ke liye apne icons upload karein.
- **Settings → Footer:** "Website Designed By Digital Dynamo" button on/off.
- Site khulte waqt logo aur ghoomta hua yarn ka gola dikhta hai (loading screen).

## Video aur GIF upload
- Ek dafa `supabase/update-3.sql` ko SQL Editor → New query mein Run karein.
- Admin mein har "Upload photo / video" button se MP4 (ya WebM) video aur GIF bhi upload hota hai (max 15 MB).
  iPhone ki .MOV video pehle MP4 mein badal lein.
- Video bina awaz ke khud chalti aur dohrati hai. Chhoti (5–10 second, 2–3 MB) video rakhein: bari video site slow karti hai
  aur Supabase free plan ka data jaldi khatam hota hai.
- Google aur WhatsApp preview mein photo hi aati hai, is liye product ki kam az kam ek photo gallery mein zaroor rakhein.
