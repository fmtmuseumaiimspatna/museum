"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase, Category, Specimen } from "@/lib/supabase";
import { ArrowLeft, Plus, Pencil, Trash2, LogOut, ImagePlus, X, Save, RefreshCw } from "lucide-react";

const blankCategory = { name: "", slug: "", description: "", sort_order: 0, is_active: true };
const blankSpecimen = { category_id: "", name: "", catalogue_no: "", description: "", identifying_features: "", educational_value: "", is_active: true };

export default function AdminDashboard() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Specimen[]>([]);
  const [tab, setTab] = useState<"specimens"|"categories">("specimens");
  const [categoryForm, setCategoryForm] = useState<any>(null);
  const [specimenForm, setSpecimenForm] = useState<any>(null);
  const [imageFile, setImageFile] = useState<File|null>(null);
  const [existingImage, setExistingImage] = useState<string|null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const db = getSupabase();
    const [c,s] = await Promise.all([
      db.from("categories").select("*").order("sort_order"),
      db.from("specimens").select("*").order("created_at", {ascending:false}),
    ]);
    if (c.error) throw c.error; if (s.error) throw s.error;
    setCategories(c.data || []); setItems(s.data || []);
  }, []);

  useEffect(() => {
    const db = getSupabase();
    db.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = db.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => { if (session) load().catch(e => setMessage(e.message)); }, [session, load]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try { const {error} = await getSupabase().auth.signInWithPassword({email,password}); if (error) throw error; }
    catch(e) { setMessage(e instanceof Error ? e.message : "Login failed."); }
    finally { setBusy(false); }
  }
  async function signOut() { await getSupabase().auth.signOut(); setSession(null); }
  const slugify = (s:string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const db = getSupabase();
      const payload = {...categoryForm, slug: categoryForm.slug || slugify(categoryForm.name)};
      const result = categoryForm.id ? await db.from("categories").update(payload).eq("id",categoryForm.id) : await db.from("categories").insert(payload);
      if (result.error) throw result.error;
      setCategoryForm(null); await load(); setMessage("Category saved successfully.");
    } catch(e) { setMessage(e instanceof Error ? e.message : "Could not save category."); }
    finally { setBusy(false); }
  }
  async function deleteCategory(c:Category) {
    if (!confirm(`Delete category "${c.name}"? Categories containing specimens cannot be deleted.`)) return;
    const {error} = await getSupabase().from("categories").delete().eq("id",c.id);
    if (error) setMessage(error.message); else { await load(); setMessage("Category deleted."); }
  }
  async function saveSpecimen(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const db = getSupabase();
      let image_url = specimenForm.image_url || null, image_path = specimenForm.image_path || null;
      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const {error: uploadError} = await db.storage.from("specimen-images").upload(path,imageFile,{upsert:false,contentType:imageFile.type});
        if (uploadError) throw uploadError;
        const {data} = db.storage.from("specimen-images").getPublicUrl(path);
        image_url = data.publicUrl; image_path = path;
        if (specimenForm.image_path) await db.storage.from("specimen-images").remove([specimenForm.image_path]);
      }
      const payload = {...specimenForm, image_url, image_path, catalogue_no: specimenForm.catalogue_no || null};
      delete payload.id;
      const result = specimenForm.id ? await db.from("specimens").update(payload).eq("id",specimenForm.id) : await db.from("specimens").insert(payload);
      if (result.error) throw result.error;
      setSpecimenForm(null); setImageFile(null); await load(); setMessage("Specimen saved successfully.");
    } catch(e) { setMessage(e instanceof Error ? e.message : "Could not save specimen."); }
    finally { setBusy(false); }
  }
  async function deleteSpecimen(item:Specimen) {
    if (!confirm(`Delete specimen "${item.name}"? This cannot be undone.`)) return;
    const db = getSupabase();
    const {error} = await db.from("specimens").delete().eq("id",item.id);
    if (error) { setMessage(error.message); return; }
    if (item.image_path) await db.storage.from("specimen-images").remove([item.image_path]);
    await load(); setMessage("Specimen deleted.");
  }
  async function removeImage() {
    if (!confirm("Remove the current specimen image?")) return;
    if (specimenForm.image_path) await getSupabase().storage.from("specimen-images").remove([specimenForm.image_path]);
    setSpecimenForm({...specimenForm,image_url:null,image_path:null}); setExistingImage(null);
  }

  if (!session) return <main className="admin-login-page"><a href="../" className="back-link"><ArrowLeft size={16}/> Back to museum</a><form className="login-card" onSubmit={signIn}><div className="login-symbol">FMT</div><div className="section-kicker">MUSEUM ADMINISTRATION</div><h1>Administrator login</h1><p>Sign in with your authorised department account to manage the museum catalogue.</p><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label>{message && <div className="notice error">{message}</div>}<button className="button button-dark full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button><small>Access is restricted to authorised administrators.</small></form></main>;

  const filtered = items.filter(i => `${i.name} ${i.catalogue_no||""}`.toLowerCase().includes(search.toLowerCase()));
  return <main className="admin-page"><header className="admin-header"><a className="brand" href="../"><span className="brand-mark">FMT</span><span><b>FMT MUSEUM</b><small>ADMINISTRATION · AIIMS PATNA</small></span></a><div><button className="outline-button" onClick={()=>load()}><RefreshCw size={15}/> Refresh</button><button className="outline-button" onClick={signOut}><LogOut size={15}/> Sign out</button></div></header>
    <div className="admin-content"><div className="admin-welcome"><div><div className="section-kicker">CONTROL PANEL</div><h1>Museum catalogue</h1><p>Manage categories and specimen records.</p></div><a className="back-link" href="../"><ArrowLeft size={15}/> View public museum</a></div>
    {message && <div className="notice">{message}<button onClick={()=>setMessage("")}><X size={15}/></button></div>}
    <div className="admin-stats"><div><strong>{categories.length}</strong><span>Categories</span></div><div><strong>{items.length}</strong><span>Specimens</span></div><div><strong>{items.filter(i=>i.is_active).length}</strong><span>Published specimens</span></div></div>
    <div className="admin-tabs"><button className={tab==="specimens"?"selected":""} onClick={()=>setTab("specimens")}>Specimens</button><button className={tab==="categories"?"selected":""} onClick={()=>setTab("categories")}>Categories</button></div>
    {tab==="categories" ? <section className="admin-panel"><div className="panel-heading"><div><h2>Categories</h2><p>Create and organise museum collections.</p></div><button className="button button-dark" onClick={()=>setCategoryForm({...blankCategory})}><Plus size={16}/> Add category</button></div>
      <div className="admin-list">{categories.map(c=><div className="admin-list-row" key={c.id}><div><b>{c.name}</b><small>{c.slug} · {items.filter(i=>i.category_id===c.id).length} specimens · {c.is_active?"Published":"Hidden"}</small></div><div className="row-actions"><button onClick={()=>setCategoryForm({...c})} aria-label="Edit category"><Pencil/></button><button onClick={()=>deleteCategory(c)} aria-label="Delete category"><Trash2/></button></div></div>)}</div>
    </section> : <section className="admin-panel"><div className="panel-heading"><div><h2>Specimen records</h2><p>Add photographs and educational descriptions.</p></div><button className="button button-dark" onClick={()=>{setSpecimenForm({...blankSpecimen,image_url:null,image_path:null});setImageFile(null);setExistingImage(null);}}><Plus size={16}/> Add specimen</button></div>
      <input className="admin-search" placeholder="Search specimens..." value={search} onChange={e=>setSearch(e.target.value)}/><div className="admin-list">{filtered.map(i=><div className="admin-list-row" key={i.id}><div className="admin-item-thumb">{i.image_url?<img src={i.image_url} alt=""/>:<ImagePlus/>}</div><div className="admin-item-main"><b>{i.name}</b><small>{categories.find(c=>c.id===i.category_id)?.name || "No category"} · {i.catalogue_no || "No catalogue number"} · {i.is_active?"Published":"Hidden"}</small></div><div className="row-actions"><button onClick={()=>{setSpecimenForm({...i});setImageFile(null);setExistingImage(i.image_url);}} aria-label="Edit specimen"><Pencil/></button><button onClick={()=>deleteSpecimen(i)} aria-label="Delete specimen"><Trash2/></button></div></div>)}</div>
    </section>}
    </div>
    {categoryForm && <div className="modal-backdrop" onClick={()=>setCategoryForm(null)}><form className="admin-form-modal" onSubmit={saveCategory} onClick={e=>e.stopPropagation()}><div className="form-title"><h2>{categoryForm.id?"Edit category":"Add category"}</h2><button type="button" onClick={()=>setCategoryForm(null)}><X/></button></div><label>Category name *<input required value={categoryForm.name} onChange={e=>setCategoryForm({...categoryForm,name:e.target.value})}/></label><label>URL slug<input value={categoryForm.slug} onChange={e=>setCategoryForm({...categoryForm,slug:e.target.value})} placeholder="Automatically generated from name"/></label><label>Description<textarea rows={3} value={categoryForm.description||""} onChange={e=>setCategoryForm({...categoryForm,description:e.target.value})}/></label><label>Display order<input type="number" value={categoryForm.sort_order} onChange={e=>setCategoryForm({...categoryForm,sort_order:Number(e.target.value)})}/></label><label className="check-label"><input type="checkbox" checked={categoryForm.is_active} onChange={e=>setCategoryForm({...categoryForm,is_active:e.target.checked})}/> Published on public website</label><button className="button button-dark full" disabled={busy}><Save size={16}/> Save category</button></form></div>}
    {specimenForm && <div className="modal-backdrop" onClick={()=>setSpecimenForm(null)}><form className="admin-form-modal wide" onSubmit={saveSpecimen} onClick={e=>e.stopPropagation()}><div className="form-title"><h2>{specimenForm.id?"Edit specimen":"Add specimen"}</h2><button type="button" onClick={()=>setSpecimenForm(null)}><X/></button></div><label>Specimen name *<input required value={specimenForm.name} onChange={e=>setSpecimenForm({...specimenForm,name:e.target.value})}/></label><label>Category *<select required value={specimenForm.category_id} onChange={e=>setSpecimenForm({...specimenForm,category_id:e.target.value})}><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Catalogue number<input value={specimenForm.catalogue_no||""} onChange={e=>setSpecimenForm({...specimenForm,catalogue_no:e.target.value})}/></label><label>Short description<textarea rows={3} value={specimenForm.description||""} onChange={e=>setSpecimenForm({...specimenForm,description:e.target.value})}/></label><label>Identifying features<textarea rows={3} value={specimenForm.identifying_features||""} onChange={e=>setSpecimenForm({...specimenForm,identifying_features:e.target.value})}/></label><label>Educational value<textarea rows={3} value={specimenForm.educational_value||""} onChange={e=>setSpecimenForm({...specimenForm,educational_value:e.target.value})}/></label><label>Specimen photograph<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setImageFile(e.target.files?.[0]||null)}/></label>{(imageFile || existingImage || specimenForm.image_url) && <div className="image-preview">{imageFile?<span>Selected: {imageFile.name}</span>:<img src={existingImage||specimenForm.image_url} alt="Current specimen"/>}{(existingImage||specimenForm.image_url)&&<button type="button" onClick={removeImage}>Remove current image</button>}</div>}<label className="check-label"><input type="checkbox" checked={specimenForm.is_active} onChange={e=>setSpecimenForm({...specimenForm,is_active:e.target.checked})}/> Published on public website</label><button className="button button-dark full" disabled={busy}><Save size={16}/>{busy?"Saving...":"Save specimen"}</button></form></div>}
  </main>;
}
