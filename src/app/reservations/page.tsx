'use client';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
type Variant={id:string;vehicleId:string;name:string;price:string;rangeKm:number;vehicleName:string};
type Dealer={id:string;name:string;city:string};
type Reservation={id:string;status:string;createdAt:string;vehicleName:string;variantName:string;variantPrice:string;dealershipName:string;dealershipCity:string;proposedAmount:string|null;proposalStatus:string|null;salesNote:string|null};
const input={width:'100%',padding:'12px 14px',border:'1px solid #d8ddd8',borderRadius:8,background:'#fff',color:'#17221c',marginTop:7,font:'inherit'} as const;
const label={display:'block',fontSize:13,fontWeight:600,color:'#34443a'} as const;
export default function ReservationsPage(){
 const [variants,setVariants]=useState<Variant[]>([]); const [dealers,setDealers]=useState<Dealer[]>([]); const [items,setItems]=useState<Reservation[]>([]);
 const [form,setForm]=useState({name:'',email:'',phone:'',city:'',variantId:'',dealershipId:'',proposedAmount:'',customerNote:''});
 const [email,setEmail]=useState(''); const [busy,setBusy]=useState(false); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [message,setMessage]=useState('');
 const selected=variants.find(v=>v.id===form.variantId);
 async function load(emailValue?:string){
  const query=emailValue?('?email='+encodeURIComponent(emailValue)):'';
  const res=await fetch('/api/reservations'+query,{cache:'no-store'}); const data=await res.json();
  if(!res.ok)throw new Error(data.error||'Unable to load reservations.');
  setVariants(data.variants||[]);setDealers(data.dealerships||[]);setItems(data.reservations||[]);
 }
 useEffect(()=>{const saved=localStorage.getItem('aureon-customer-email')||'';setEmail(saved);setForm(f=>({...f,email:saved,name:sessionStorage.getItem('aureon-demo-name')||''}));load(saved||undefined).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
 function change(key:keyof typeof form,value:string){setForm(f=>({...f,[key]:value}));}
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');setMessage('');
  try{const v=variants.find(x=>x.id===form.variantId);if(!v)throw new Error('Choose a vehicle variant.');
   const res=await fetch('/api/reservations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,vehicleId:v.vehicleId,proposedAmount:Number(form.proposedAmount)})});
   const data=await res.json();if(!res.ok)throw new Error(data.error||'Could not submit reservation.');
   setMessage(data.message);localStorage.setItem('aureon-customer-email',form.email);setEmail(form.email);await load(form.email);
  }catch(e){setError(e instanceof Error?e.message:'Something went wrong.');}finally{setBusy(false);}
 }
 async function find(e:FormEvent){e.preventDefault();setLoading(true);setError('');try{await load(email);localStorage.setItem('aureon-customer-email',email);}catch(e){setError(e instanceof Error?e.message:'Unable to load.');}finally{setLoading(false);}}
 return <main className="container" style={{paddingBottom:60}}><header className="nav"><Link href="/" className="brand">AUREON MOTORS</Link><Link href="/dashboard" className="muted">Customer dashboard</Link></header>
 <div style={{padding:'48px 0 24px'}}><div className="eyebrow">Own the Aster X</div><h1 style={{fontSize:38,fontWeight:500}}>Reservation & price proposal</h1><p className="muted">Choose your preferred variant, dealership and proposed purchase price.</p></div>
 <section className="panel" style={{maxWidth:850}}><h2 style={{fontSize:24}}>Submit a reservation</h2>
 {error&&<p role="alert" style={{color:'#a33225',marginTop:12}}>{error}</p>}{message&&<p role="status" style={{background:'#edf7ef',padding:12,borderRadius:8,marginTop:12}}>{message}</p>}
 {loading?<p className="muted">Loading variants…</p>:<form onSubmit={submit} style={{marginTop:20}}><div className="cards" style={{gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:15}}>
 <label style={label}>Full name<input required minLength={2} value={form.name} onChange={e=>change('name',e.target.value)} style={input}/></label>
 <label style={label}>Email<input required type="email" value={form.email} onChange={e=>change('email',e.target.value)} style={input}/></label>
 <label style={label}>Phone<input required minLength={7} value={form.phone} onChange={e=>change('phone',e.target.value)} style={input}/></label>
 <label style={label}>City<input required value={form.city} onChange={e=>change('city',e.target.value)} style={input}/></label>
 <label style={label}>Vehicle variant<select required value={form.variantId} onChange={e=>change('variantId',e.target.value)} style={input}><option value="">Select variant</option>{variants.map(v=><option key={v.id} value={v.id}>{v.vehicleName} · {v.name} · ₹{Number(v.price).toLocaleString('en-IN')}</option>)}</select></label>
 <label style={label}>Dealership<select required value={form.dealershipId} onChange={e=>change('dealershipId',e.target.value)} style={input}><option value="">Select dealership</option>{dealers.map(d=><option key={d.id} value={d.id}>{d.name} · {d.city}</option>)}</select></label>
 <label style={label}>Your proposed price (₹)<input required type="number" min="1" step="1" value={form.proposedAmount} onChange={e=>change('proposedAmount',e.target.value)} style={input} placeholder={selected?String(Number(selected.price)):'Enter amount in rupees'}/></label>
 </div><label style={{...label,marginTop:15}}>Message to sales team<textarea rows={3} maxLength={1000} value={form.customerNote} onChange={e=>change('customerNote',e.target.value)} style={{...input,resize:'vertical'}} placeholder="Optional details about your reservation"/></label>
 <button className="btn" type="submit" disabled={busy||variants.length===0||dealers.length===0} style={{marginTop:18}}>{busy?'Submitting…':'Submit reservation & proposal'}</button></form>}</section>
 <section className="section"><h2>My reservations</h2><form onSubmit={find} style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:14}}><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email used for reservation" style={{...input,flex:'1 1 260px',marginTop:0}}/><button className="btn secondary" type="submit">Find reservations</button></form>
 {items.length===0?<p className="muted" style={{marginTop:16}}>No reservations found for this email.</p>:<div style={{display:'grid',gap:12,marginTop:16}}>{items.map(x=><article className="panel" key={x.id}><div className="eyebrow">{x.status.replaceAll('_',' ')}</div><h3 style={{fontSize:20,marginTop:7}}>{x.vehicleName} · {x.variantName}</h3><p className="muted">{x.dealershipName} · {x.dealershipCity}</p><p style={{marginTop:10}}>Listed price: ₹{Number(x.variantPrice).toLocaleString('en-IN')}</p><p>Your proposal: ₹{Number(x.proposedAmount||0).toLocaleString('en-IN')}</p><p style={{marginTop:6}}>Proposal status: <strong>{(x.proposalStatus||'PENDING_REVIEW').replaceAll('_',' ')}</strong></p>{x.salesNote&&<p className="muted" style={{marginTop:6}}>Sales team: {x.salesNote}</p>}{x.proposalStatus==='COUNTEROFFERED'&&<div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:14}}><button className="btn" type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/reservations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({reservationId:x.id,email,decision:'ACCEPT'})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to accept counteroffer.');setMessage(d.message);await load(email);}catch(e){setError(e instanceof Error?e.message:'Unable to save decision.');}finally{setBusy(false);}}}>Accept counteroffer</button><button className="btn secondary" type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/reservations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({reservationId:x.id,email,decision:'DECLINE'})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to decline counteroffer.');setMessage(d.message);await load(email);}catch(e){setError(e instanceof Error?e.message:'Unable to save decision.');}finally{setBusy(false);}}}>Decline counteroffer</button></div>}{x.proposalStatus==='ACCEPTED'&&<p style={{color:'#245b36',marginTop:10,fontWeight:600}}>Counteroffer accepted. Reservation approved.</p>}{x.proposalStatus==='DECLINED'&&<p className="muted" style={{marginTop:10}}>Counteroffer declined.</p>}<p className="muted" style={{fontSize:11,marginTop:8}}>Request ID: {x.id}</p></article>)}</div>}</section>
 <p className="muted" style={{fontSize:11}}>Demo workflow: email-based lookup is not secure authentication. Do not enter real payment details; this prototype does not collect deposits or guarantee a vehicle allocation.</p></main>;
}