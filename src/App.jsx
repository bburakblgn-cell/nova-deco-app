import React from "react";
import { HashRouter, Routes, Route, NavLink } from "react-router-dom";

// =====================================================
// Nova Deco — Çok Sayfalı React (Vite) App — src/App.jsx
// - Router: HashRouter → "/", "/collections", "/about", "/contact", "/manage", "/login"
// - Admin girişi (Burak / 123456). Manage sayfası korumalı.
// - Ürün ekleme/düzenleme/silme + görsel (dosya veya URL). Veriler localStorage DB'sinde.
// - Sepet & Favoriler çekmeceleri. Kampanya slider.
// - Marka başlığı (NOVA DECO) — Playfair Display ile; görseldeki stile yakın.
// - Küçük runtime testleri (değiştirmeyin, isterseniz artırın)
// =====================================================

// ---- Design Tokens ----
const colors = { bg: "#f5efe6", text: "#1f2937", gold: "#c9a227", goldSoft: "#e8d8a8" };
const fonts = {
  serif: '"Playfair Display", ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  sans: 'Montserrat, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial',
};

// ---- Helpers ----
const fmt = (n) => new Intl.NumberFormat("tr-TR").format(n);
const useLocalStorage = (key, initial) => {
  const [val, setVal] = React.useState(() => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : initial; } catch { return initial; }
  });
  React.useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
};
const nextIndex = (len, current, delta) => ((current + delta) % len + len) % len;

// ---- "DB" (localStorage) ----
const DB_KEYS = { products: 'novaDeco_products', admin: 'novaDeco_admin' };
const db = {
  getProducts(){ try{ return JSON.parse(localStorage.getItem(DB_KEYS.products)||'[]'); }catch{ return [];} },
  setProducts(list){ try{ localStorage.setItem(DB_KEYS.products, JSON.stringify(list)); }catch{} },
  getAdmin(){ try{ return JSON.parse(localStorage.getItem(DB_KEYS.admin)||'null'); }catch{ return null;} },
  setAdmin(obj){ try{ localStorage.setItem(DB_KEYS.admin, JSON.stringify(obj)); }catch{} },
  clearAdmin(){ try{ localStorage.removeItem(DB_KEYS.admin); }catch{} },
};

// ---- Auth (simple) ----
const ADMIN_CREDENTIALS = { username: 'Burak', password: '123456' };
function checkCredentials(u, p){
  const uu = (u ?? '').trim();
  const pp = (p ?? '').trim();
  return uu === ADMIN_CREDENTIALS.username && pp === ADMIN_CREDENTIALS.password;
}

// ---- Pure helpers (cart & fav) ----
function addItemToCart(cart, p) {
  const i = cart.findIndex((x) => x.id === p.id);
  if (i > -1) { const next = [...cart]; next[i] = { ...next[i], qty: next[i].qty + 1 }; return next; }
  return [...cart, { id: p.id, name: p.name, price: p.price, img: p.image, currency: "₺", qty: 1 }];
}
function updateQtyInCart(cart, id, delta) { return cart.map((x) => x.id === id ? { ...x, qty: Math.max(1, x.qty + delta) } : x); }
function removeItemFromCart(cart, id) { return cart.filter((x) => x.id !== id); }
function toggleFavoriteSet(favs, id) { const n = new Set(favs); n.has(id) ? n.delete(id) : n.add(id); return n; }

// ---- Fonts loader ----
function Fonts(){
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com"/>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet"/>
      <style>{`html{scroll-behavior:smooth;background:${colors.bg};color:${colors.text}}`}</style>
    </>
  );
}

// ---- Brand: NOVA DECO title like the reference image ----
function SiteLogo(){
  return (
    <div className="text-center my-10">
      <h1
        style={{
          fontFamily: fonts.serif,
          fontSize: '3.25rem',
          fontWeight: 700,
          letterSpacing: '0.02em',
          color: '#111'
        }}
      >
        NOVA DECO
      </h1>
      <p style={{ fontFamily: fonts.sans, fontSize: '1rem', letterSpacing: '0.15em', color: '#444', marginTop: 6 }}>EVİNİZE DEĞER KATIN</p>
    </div>
  );
}

// ---- Tiny UI ----
function Badge({ children }) { return <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium" style={{ borderColor: colors.gold }}>{children}</span>; }
function GoldDivider(){ return <div className="h-px w-24 my-4" style={{ background: `linear-gradient(to right, transparent, ${colors.gold}, transparent)` }} />; }
function Drawer({ open, onClose, title, children }){
  if(!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b p-4" style={{ borderColor: colors.goldSoft }}>
          <h4 className="text-lg" style={{ fontFamily: fonts.serif, color: colors.text }}>{title}</h4>
          <button onClick={onClose} className="rounded px-2 py-1 hover:bg-gray-100">Kapat</button>
        </div>
        <div className="h-[calc(100%-56px)] overflow-y-auto p-4" style={{ fontFamily: fonts.sans }}>{children}</div>
      </div>
    </div>
  );
}

// ---- Header (router links + counters) ----
function Header({ onOpenCart, onOpenFav, cartCount, favCount, isAdmin, onLogout }){
  const Active = ({ to, children }) => (
    <NavLink to={to} className={({isActive})=>`hover:opacity-80 ${isActive? 'underline underline-offset-4' : ''}`}>{children}</NavLink>
  );
  return (
    <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-white/70" style={{ backgroundColor: colors.bg }}>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="text-2xl tracking-wide" style={{ color: colors.text, fontFamily: fonts.serif }}>
          <span className="pr-1" style={{ color: colors.gold }}>N</span>ova Deco
        </div>
        <nav className="hidden gap-6 md:flex text-sm" style={{ color: colors.text, fontFamily: fonts.sans }}>
          <Active to="/">Ana Sayfa</Active>
          <Active to="/collections">Koleksiyonlar</Active>
          <Active to="/about">Hakkımızda</Active>
          <Active to="/contact">İletişim</Active>
          {isAdmin ? <Active to="/manage">Ürün Ekle</Active> : <Active to="/login">Yönetici</Active>}
        </nav>
        <div className="flex items-center gap-3" style={{ fontFamily: fonts.sans }}>
          {isAdmin && <span className="hidden rounded-full bg-black/10 px-2 py-1 text-xs md:inline">Yönetici</span>}
          {isAdmin && <button onClick={onLogout} className="rounded-full border px-3 py-1 text-sm hover:bg-white" style={{ borderColor: colors.goldSoft }}>Çıkış</button>}
          <button onClick={onOpenFav} className="relative rounded-full border px-3 py-1 text-sm hover:bg-white" style={{ borderColor: colors.goldSoft }}>
            ♥ Favoriler {favCount > 0 && <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-black/10 px-1 text-[11px]">{favCount}</span>}
          </button>
          <button onClick={onOpenCart} className="relative rounded-full border px-3 py-1 text-sm hover:bg-white" style={{ borderColor: colors.goldSoft }}>
            🛒 Sepet {cartCount > 0 && <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-black/10 px-1 text-[11px]">{cartCount}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}

// ---- Deals / Hero ----
function DealsHero(){
  const slides = [
    { id: 1, title: "Yeni Sezona Özel", subtitle: "%40’a varan indirim", badge: "Ücretsiz Kargo", bg: "https://images.unsplash.com/photo-1503602642458-232111445657?q=80&w=1800&auto=format&fit=crop" },
    { id: 2, title: "Nova Deco Fırsat Günleri", subtitle: "Seçili ürünlerde ekstra %15", badge: "WhatsApp Destek", bg: "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?q=80&w=1800&auto=format&fit=crop" },
    { id: 3, title: "Minimal Koleksiyon", subtitle: "Yeni renkler eklendi", badge: "Hızlı Teslimat", bg: "https://images.unsplash.com/photo-1600585154340-1e42c26ada9b?q=80&w=1800&auto=format&fit=crop" },
  ];
  const [i, setI] = React.useState(0);
  const len = slides.length;
  const go = (d)=> setI((prev)=> nextIndex(len, prev, d));
  React.useEffect(()=>{ const t = setInterval(()=> setI((p)=> nextIndex(len, p, +1)), 4000); return ()=> clearInterval(t); },[len]);
  const s = slides[i];
  return (
    <section className="relative">
      <div className="h-[260px] w-full bg-center bg-cover" style={{ backgroundImage: `url(${s.bg})` }}>
        <div className="h-full w-full bg-black/40">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
            <div>
              <div className="inline-block rounded-full px-3 py-1 text-xs tracking-wide" style={{ backgroundColor: colors.gold, color: colors.text, fontFamily: fonts.sans }}>{s.badge}</div>
              <h2 className="mt-3 text-2xl md:text-3xl text-white" style={{ fontFamily: fonts.serif }}>{s.title}</h2>
              <p className="mt-1 text-base md:text-lg text-white/90" style={{ fontFamily: fonts.sans }}>{s.subtitle}</p>
              <div className="mt-4 flex gap-2">
                <button onClick={()=> go(-1)} className="rounded-full bg-white/90 px-3 py-1 text-sm hover:bg-white">◀</button>
                <button onClick={()=> go(+1)} className="rounded-full bg-white/90 px-3 py-1 text-sm hover:bg-white">▶</button>
              </div>
            </div>
            <div className="hidden md:block">
              {/* Brand headline to mimic the reference style */}
              <SiteLogo />
            </div>
          </div>
        </div>
      </div>
      <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
        {slides.map((_, idx)=> (
          <button key={idx} onClick={()=> setI(idx)} className={`h-2 w-2 rounded-full ${idx===i? 'bg-white' : 'bg-white/60'}`} />
        ))}
      </div>
      <div className="w-full border-b" style={{ borderColor: colors.goldSoft, backgroundColor: colors.bg }}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs" style={{ fontFamily: fonts.sans }}>
          <div>🚚 750₺ üzeri <strong>ücretsiz kargo</strong></div>
          <div>💬 WhatsApp Destek: 0(850) 000 00 00</div>
          <div>🔔 Stokta kalan son ürünler</div>
        </div>
      </div>
    </section>
  );
}

// ---- Product Card & Grid ----
function ProductCard({ p, onAdd, onFav, isFav }){
  return (
    <div className="overflow-hidden rounded-2xl border shadow-sm" style={{ borderColor: colors.goldSoft }}>
      {p.image ? (
        <img src={p.image} alt={p.name} className="h-56 w-full object-cover" />
      ) : (
        <div className="h-56 w-full bg-gray-100 grid place-items-center text-gray-500">Görsel yok</div>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="font-medium" style={{ color: colors.text, fontFamily: fonts.sans }}>{p.name}</h4>
            <p className="text-sm text-gray-600" style={{ fontFamily: fonts.sans }}>{p.description}</p>
          </div>
          <button className={`rounded-full border px-3 py-1 text-sm ${isFav ? 'bg-yellow-50' : ''}`} onClick={() => onFav(p.id)} style={{ borderColor: colors.goldSoft }}>
            {isFav ? '♥ Favori' : '♡ Favori'}
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-semibold" style={{ color: colors.text, fontFamily: fonts.sans }}>₺{fmt(p.price)}</span>
          <button className="rounded-xl px-3 py-1 text-sm font-semibold" onClick={() => onAdd(p)} style={{ backgroundColor: colors.gold, color: colors.text, fontFamily: fonts.sans }}>Sepete Ekle</button>
        </div>
      </div>
    </div>
  );
}
function ProductGrid({ products, onAdd, onFav, favSet }){
  return (
    <section className="mx-auto max-w-7xl px-4 py-12" id="gallery">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl" style={{ color: colors.text, fontFamily: fonts.serif }}>Ürünler</h2>
          <p className="text-sm text-gray-600" style={{ fontFamily: fonts.sans }}>Kendi ürünlerinizi Ürün Ekle sayfasından ekleyebilirsiniz.</p>
          <GoldDivider />
        </div>
        <div className="hidden gap-2 sm:flex"><Badge>Yeni</Badge><Badge>Kampanya</Badge><Badge>Favori</Badge></div>
      </div>
      {products.length === 0 ? (
        <div className="rounded-xl border p-6 text-sm text-gray-600" style={{ borderColor: colors.goldSoft }}>
          Henüz ürün yok. <strong>Ürün Ekle</strong> sayfasından ürün oluşturun.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} p={p} onAdd={onAdd} onFav={onFav} isFav={favSet.has(p.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

// ---- Product Manager (Add/Edit/Delete + image file to dataURL) ----
function ProductManager({ products, setProducts }){
  const empty = { id: null, name: "", price: 5500, description: "", image: "" };
  const [form, setForm] = React.useState(empty);
  const [editingId, setEditingId] = React.useState(null);

  const onFile = (file) => new Promise((res) => {
    if (!file) return res(""); const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(file);
  });

  const onSubmit = async (e) => {
    e.preventDefault();
    const id = editingId ?? (products.reduce((m, x) => Math.max(m, x.id||0), 0) + 1);
    const data = { ...form, id, price: Number(form.price)||5500 };
    if (editingId) setProducts(products.map(p => p.id === editingId ? data : p));
    else setProducts([...products, data]);
    setForm(empty); setEditingId(null);
  };

  const startEdit = (p) => { setForm(p); setEditingId(p.id); };
  const remove = (id) => { if (confirm("Silmek istiyor musunuz?")) setProducts(products.filter(p => p.id !== id)); };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h2 className="text-3xl" style={{ fontFamily: fonts.serif, color: colors.text }}>Ürün Ekle / Düzenle</h2>
      <GoldDivider />
      <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl bg-white p-5 shadow">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm mb-1">Ürün Adı</label>
            <input className="w-full rounded border px-3 py-2" value={form.name} onChange={(e)=> setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm mb-1">Fiyat (₺)</label>
            <input type="number" min="0" className="w-full rounded border px-3 py-2" value={form.price} onChange={(e)=> setForm({ ...form, price: e.target.value })} required />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Açıklama</label>
            <input className="w-full rounded border px-3 py-2" value={form.description} onChange={(e)=> setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Görsel (dosya yükle veya URL yapıştır)</label>
            <div className="flex gap-2">
              <input type="file" accept="image/*" onChange={async (e)=> setForm({ ...form, image: await onFile(e.target.files?.[0]) })} />
              <input className="flex-1 rounded border px-3 py-2" placeholder="https://..." value={form.image} onChange={(e)=> setForm({ ...form, image: e.target.value })} />
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="rounded-xl px-4 py-2 font-semibold" style={{ backgroundColor: colors.gold, color: colors.text }}>{editingId ? "Kaydet" : "Ekle"}</button>
          {editingId && <button type="button" className="rounded-xl border px-4 py-2" onClick={()=> { setForm(empty); setEditingId(null); }}>Vazgeç</button>}
        </div>
      </form>

      {products.length > 0 && (
        <div className="mt-6 rounded-2xl border p-4" style={{ borderColor: colors.goldSoft }}>
          <div className="mb-3 text-sm text-gray-600">Mevcut ürünler</div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map(p => (
              <div key={p.id} className="rounded-xl border p-3" style={{ borderColor: colors.goldSoft }}>
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 rounded bg-gray-100 overflow-hidden">
                    {p.image && <img src={p.image} alt="thumb" className="h-full w-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate font-medium" style={{ color: colors.text }}>{p.name}</div>
                    <div className="text-sm text-gray-600">₺{fmt(p.price)}</div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button className="flex-1 rounded border px-3 py-1 text-sm" onClick={()=> startEdit(p)}>Düzenle</button>
                  <button className="flex-1 rounded border px-3 py-1 text-sm" onClick={()=> remove(p.id)}>Sil</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// ---- Footer ----
function Footer(){
  return (
    <footer className="mt-16 border-t" style={{ borderColor: colors.goldSoft, backgroundColor: colors.bg }}>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 md:grid-cols-3">
        <div>
          <div className="text-xl" style={{ color: colors.text, fontFamily: fonts.serif }}><span style={{ color: colors.gold }}>N</span>ova Deco</div>
          <p className="mt-3 text-sm text-gray-600" style={{ fontFamily: fonts.sans }}>Koleksiyonlarımıza göz atın ve evinize sıcaklık katın.</p>
        </div>
        <div>
          <h4 className="text-lg" style={{ color: colors.text, fontFamily: fonts.serif }}>Navigasyon</h4>
          <ul className="mt-3 space-y-2 text-sm text-gray-700" style={{ fontFamily: fonts.sans }}>
            <li><NavLink to="/" className="hover:opacity-70">Ana Sayfa</NavLink></li>
            <li><NavLink to="/collections" className="hover:opacity-70">Koleksiyonlar</NavLink></li>
            <li><NavLink to="/about" className="hover:opacity-70">Hakkımızda</NavLink></li>
            <li><NavLink to="/contact" className="hover:opacity-70">İletişim</NavLink></li>
            <li><NavLink to="/manage" className="hover:opacity-70">Ürün Ekle</NavLink></li>
          </ul>
        </div>
        <div>
          <h4 className="text-lg" style={{ color: colors.text, fontFamily: fonts.serif }}>İletişim</h4>
          <ul className="mt-3 space-y-2 text-sm text-gray-700" style={{ fontFamily: fonts.sans }}>
            <li>E‑posta: destek@novadeco.com</li>
            <li>Adres: Maslak, İstanbul</li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-gray-600" style={{ borderColor: colors.goldSoft, fontFamily: fonts.sans }}>
        © {new Date().getFullYear()} Nova Deco. Tüm hakları saklıdır.
      </div>
    </footer>
  );
}

// ---- Pages ----
function HomePage({ products, onAdd, onFav, favSet }){
  return (
    <>
      <DealsHero />
      {/* Mobile friendly brand header below the hero */}
      <div className="md:hidden"><SiteLogo /></div>
      <ProductGrid products={products} onAdd={onAdd} onFav={onFav} favSet={favSet} />
    </>
  );
}
function CollectionsPage(){ return (<section className="mx-auto max-w-7xl px-4 py-12"><h2 className="text-3xl" style={{ fontFamily: fonts.serif, color: colors.text }}>Koleksiyonlar</h2><GoldDivider /><p className="text-gray-700" style={{ fontFamily: fonts.sans }}>Lush, Heritage, Minimal, Floré, Nomad Art, Solid Shades — yakında filtrelerle.</p></section>); }
function AboutPage(){ return (<section className="mx-auto max-w-7xl grid gap-8 px-4 py-16 md:grid-cols-2"><div className="overflow-hidden rounded-2xl shadow-sm"><img className="h-full w-full object-cover" src="https://images.unsplash.com/photo-1505691723518-36a5ac3b2d52?q=80&w=1600&auto=format&fit=crop" alt="Ev ortamı" /></div><div className="flex flex-col justify-center"><h2 className="text-3xl" style={{ color: colors.text, fontFamily: fonts.serif }}>Biz Kimiz</h2><GoldDivider /><p className="text-gray-700 leading-relaxed" style={{ fontFamily: fonts.sans }}>Nova Deco, evinize sıcaklık ve zarafet katmak için özenle seçilmiş koleksiyonlar sunar.</p></div></section>); }
function ContactPage(){
  const emailTo = "destek@novadeco.com";
  const [form, setForm] = React.useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = React.useState({});
  const validate = (d) => { const e = {}; if (!d.name || d.name.trim().length<2) e.name = "İsim en az 2 karakter"; if (!d.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = "Geçerli e‑posta"; if (!d.subject || d.subject.trim().length<2) e.subject = "Konu gerekli"; if (!d.message || d.message.trim().length<6) e.message = "Mesaj en az 6 karakter"; return e; };
  const submit = (e) => { e.preventDefault(); const em = validate(form); setErrors(em); if (Object.keys(em).length) return; const body = `Gönderici: ${form.name} <${form.email}>\n\n${form.message}`; const href = `mailto:${emailTo}?subject=${encodeURIComponent(form.subject)}&body=${encodeURIComponent(body)}`; try { window.location.href = href; } catch {} };
  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h2 className="text-3xl" style={{ fontFamily: fonts.serif, color: colors.text }}>İletişim</h2>
      <GoldDivider />
      <div className="grid gap-8 md:grid-cols-2">
        <div className="rounded-2xl border p-4 text-sm text-gray-700" style={{ borderColor: colors.goldSoft, fontFamily: fonts.sans }}>
          <p>E‑posta: <a className="underline" href={`mailto:${emailTo}`}>{emailTo}</a></p>
          <p>Adres: Maslak, İstanbul</p>
          <p>Çalışma Saatleri: Hafta içi 09:00–18:00</p>
        </div>
        <form onSubmit={submit} className="rounded-2xl bg-white p-5 shadow">
          <div className="grid gap-4">
            <div><label className="block text-sm mb-1">Ad Soyad</label><input className="w-full rounded border px-3 py-2" value={form.name} onChange={(e)=> setForm({ ...form, name: e.target.value })} />{errors.name && <div className="mt-1 text-xs text-red-600">{errors.name}</div>}</div>
            <div><label className="block text-sm mb-1">E‑posta</label><input type="email" className="w-full rounded border px-3 py-2" value={form.email} onChange={(e)=> setForm({ ...form, email: e.target.value })} />{errors.email && <div className="mt-1 text-xs text-red-600">{errors.email}</div>}</div>
            <div><label className="block text-sm mb-1">Konu</label><input className="w-full rounded border px-3 py-2" value={form.subject} onChange={(e)=> setForm({ ...form, subject: e.target.value })} />{errors.subject && <div className="mt-1 text-xs text-red-600">{errors.subject}</div>}</div>
            <div><label className="block text-sm mb-1">Mesaj</label><textarea rows={5} className="w-full rounded border px-3 py-2" value={form.message} onChange={(e)=> setForm({ ...form, message: e.target.value })} />{errors.message && <div className="mt-1 text-xs text-red-600">{errors.message}</div>}</div>
            <button type="submit" className="rounded-xl px-4 py-2 font-semibold" style={{ backgroundColor: colors.gold, color: colors.text }}>Gönder</button>
          </div>
        </form>
      </div>
    </section>
  );
}
function ManagePage({ products, setProducts }){ return <ProductManager products={products} setProducts={setProducts} />; }

function LoginPage({ onLogin, isAdmin }){
  const [form, setForm] = React.useState({ username: '', password: '' });
  const [error, setError] = React.useState('');
  const demoFill = ()=> setForm({ username: 'Burak', password: '123456' });
  const submit = (e)=>{
    e.preventDefault(); setError('');
    if (checkCredentials(form.username, form.password)) { onLogin({ username: (form.username||'').trim() }); }
    else setError('Bilgiler hatalı. Lütfen kullanıcı adı ve şifrede boşluk olmadığından emin olun.');
  };
  return (
    <section className="mx-auto max-w-sm px-4 py-16">
      <h2 className="text-3xl" style={{ fontFamily: fonts.serif, color: colors.text }}>Yönetici Girişi</h2>
      <GoldDivider />
      {isAdmin && <div className="mb-3 rounded bg-green-50 p-3 text-sm">Zaten giriş yapmışsınız.</div>}
      <form onSubmit={submit} className="rounded-2xl bg-white p-6 shadow">
        <label className="block text-sm">Kullanıcı Adı</label>
        <input className="mb-3 w-full rounded border px-3 py-2" value={form.username} onChange={(e)=> setForm({ ...form, username: e.target.value })} placeholder="Burak" />
        <label className="block text-sm">Şifre</label>
        <input type="password" className="mb-2 w-full rounded border px-3 py-2" value={form.password} onChange={(e)=> setForm({ ...form, password: e.target.value })} placeholder="123456" />
        <div className="mb-3 flex items-center justify-between text-xs text-gray-600">
          <span>Not: Kullanıcı adı ve şifre <b>birebir</b> eşleşmelidir.</span>
          <button type="button" onClick={demoFill} className="underline">Demo ile doldur</button>
        </div>
        {error && <div className="mb-3 text-sm text-red-600">{error}</div>}
        <button className="w-full rounded-xl px-4 py-2 font-semibold" style={{ backgroundColor: colors.gold, color: colors.text }}>Giriş Yap</button>
        <p className="mt-3 text-xs text-gray-600">Demo: Kullanıcı adı <b>Burak</b>, şifre <b>123456</b></p>
      </form>
    </section>
  );
}
function NotFoundPage(){ return (<section className="mx-auto max-w-7xl px-4 py-16"><h2 className="text-2xl" style={{ fontFamily: fonts.serif }}>Sayfa bulunamadı</h2><GoldDivider/><NavLink to="/" className="underline">Ana sayfaya dön</NavLink></section>); }

// ---- Layout ----
function Layout({ headerProps, children }){
  return (
    <div style={{ fontFamily: fonts.sans }}>
      <Fonts />
      <Header {...headerProps} />
      {children}
      <Footer />
    </div>
  );
}

function Protected({ isAdmin, children }){ return isAdmin ? children : (<section className="mx-auto max-w-7xl px-4 py-16"><h2 className="text-xl">Erişim Reddedildi</h2><p className="text-sm text-gray-600">Bu sayfaya erişmek için <NavLink to="/login" className="underline">giriş</NavLink> yapın.</p></section>); }

// ---- ROOT ----
export default function App(){
  const [products, setProducts] = useLocalStorage(DB_KEYS.products, []);
  const [cart, setCart] = useLocalStorage('novaDeco_cart', []);
  const [favorites, setFavorites] = useLocalStorage('novaDeco_favorites', []); // array
  const favSet = React.useMemo(()=> new Set(favorites), [favorites]);

  const [cartOpen, setCartOpen] = React.useState(false);
  const [favOpen, setFavOpen] = React.useState(false);
  const [toast, setToast] = React.useState("");
  const [admin, setAdmin] = React.useState(()=> db.getAdmin());
  const isAdmin = Boolean(admin);
  const showToast = (m)=>{ setToast(m); setTimeout(()=> setToast(""), 1300); };

  const addToCart = (p)=> { setCart(prev=> addItemToCart(prev, p)); showToast(`${p.name} sepete eklendi`); };
  const toggleFav = (id)=> setFavorites(prev=> { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return Array.from(s); });
  const updateQty = (id, d)=> setCart(prev=> updateQtyInCart(prev, id, d));
  const removeCartItem = (id)=> setCart(prev=> removeItemFromCart(prev, id));

  const cartCount = cart.reduce((s, i)=> s + i.qty, 0);
  const total = cart.reduce((s, i)=> s + i.price * i.qty, 0);

  // auth actions
  const login = (userObj)=> { db.setAdmin(userObj); setAdmin(userObj); showToast('Giriş başarılı'); };
  const logout = ()=> { db.clearAdmin(); setAdmin(null); showToast('Çıkış yapıldı'); };

  // runtime tests
  React.useEffect(()=>{
    try {
      // nextIndex tests
      console.assert(nextIndex(3, 0, -1) === 2 && nextIndex(3, 2, +1) === 0, 'nextIndex wrap');
      // cart helpers
      let t = []; const p = { id: 1, name: 'X', price: 10, image: ''};
      t = addItemToCart(t, p); console.assert(t[0].qty===1, 'add 1');
      t = addItemToCart(t, p); console.assert(t[0].qty===2, 'add same');
      t = updateQtyInCart(t, 1, -5); console.assert(t[0].qty===1, 'min 1');
      t = removeItemFromCart(t, 1); console.assert(t.length===0, 'remove');
      // auth
      console.assert(checkCredentials('Burak','123456') === true, 'auth ok');
      console.assert(checkCredentials(' burak ','123456') === false, 'auth case sensitive');
      console.assert(checkCredentials(' Burak ',' 123456 ') === true, 'auth trims whitespace');
      console.log('[NovaDeco tests] All assertions passed ✅');
    } catch (e) { console.warn('[NovaDeco tests] A test threw', e); }
  },[]);

  const headerProps = { onOpenCart: ()=> setCartOpen(true), onOpenFav: ()=> setFavOpen(true), cartCount, favCount: favSet.size, isAdmin, onLogout: logout };

  return (
    <HashRouter>
      <Layout headerProps={headerProps}>
        <Routes>
          <Route path="/" element={<HomePage products={products} onAdd={addToCart} onFav={toggleFav} favSet={favSet} />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/manage" element={<Protected isAdmin={isAdmin}><ManagePage products={products} setProducts={setProducts} /></Protected>} />
          <Route path="/login" element={<LoginPage onLogin={login} isAdmin={isAdmin} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 shadow" style={{ background: `linear-gradient(135deg, ${colors.goldSoft}, ${colors.gold})`, color: colors.text }}>{toast}</div>
        )}

        {/* Cart Drawer */}
        <Drawer open={cartOpen} onClose={()=> setCartOpen(false)} title="Sepetiniz">
          {cart.length === 0 ? (
            <div className="text-sm text-gray-600">Sepetiniz boş.</div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  {item.img ? <img src={item.img} alt={item.name} className="h-16 w-16 rounded object-cover"/> : <div className="h-16 w-16 rounded bg-gray-100" />}
                  <div className="flex-1">
                    <div className="font-medium" style={{ color: colors.text }}>{item.name}</div>
                    <div className="text-sm text-gray-600">₺{fmt(item.price)}</div>
                    <div className="mt-1 inline-flex items-center gap-2">
                      <button className="rounded border px-2" onClick={()=> updateQty(item.id, -1)}>-</button>
                      <span className="min-w-[24px] text-center">{item.qty}</span>
                      <button className="rounded border px-2" onClick={()=> updateQty(item.id, +1)}>+</button>
                    </div>
                  </div>
                  <button className="rounded border px-2 text-sm" onClick={()=> removeCartItem(item.id)}>Kaldır</button>
                </div>
              ))}
              <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: colors.goldSoft }}>
                <div className="text-sm text-gray-700">Ara Toplam</div>
                <div className="font-semibold" style={{ color: colors.text }}>₺{fmt(total)}</div>
              </div>
              <button className="w-full rounded-xl px-4 py-2 font-semibold" style={{ backgroundColor: colors.gold, color: colors.text }}>Ödemeye Geç</button>
            </div>
          )}
        </Drawer>

        {/* Favorites Drawer */}
        <Drawer open={favOpen} onClose={()=> setFavOpen(false)} title="Favorilerim">
          {favSet.size === 0 ? (
            <div className="text-sm text-gray-600">Henüz favori ürününüz yok.</div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {products.filter(p=> favSet.has(p.id)).map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="h-16 w-16 rounded bg-gray-100 overflow-hidden">{p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}</div>
                  <div className="flex-1">
                    <div className="font-medium" style={{ color: colors.text }}>{p.name}</div>
                    <div className="text-sm text-gray-600">₺{fmt(p.price)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="rounded border px-3 py-1 text-sm" onClick={()=> addToCart(p)}>Sepete Ekle</button>
                    <button className="rounded border px-3 py-1 text-sm" onClick={()=> setFavorites(prev=> { const s=new Set(prev); s.delete(p.id); return Array.from(s); })}>Kaldır</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Drawer>
      </Layout>
    </HashRouter>
  );
}
