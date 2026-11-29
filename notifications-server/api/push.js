import webpush from 'web-push';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
const origin='https://www.intimeconviction.fr';
const categories=['audience','requisitions','verdict'];
const hash=s=>createHash('sha256').update(s).digest('hex');
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const validToken=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function validSubscription(s){
 if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048||!s.keys)return false;
 try{
  const u=new URL(s.endpoint);
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash)return false;
  const allowed=['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','wns.windows.com'];
  if(!allowed.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return false;
  return /^[A-Za-z0-9_-]{80,100}$/.test(s.keys.p256dh)&&/^[A-Za-z0-9_-]{20,30}$/.test(s.keys.auth);
 }catch{return false;}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Vary','Origin');
 if(req.headers.origin===origin){
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,DELETE,OPTIONS');
 }
 if(req.method==='OPTIONS')return res.status(req.headers.origin===origin?204:403).end();
 const action=req.query.action;
 const env=process.env;
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY||!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_KEY||!env.VAPID_SUBJECT)return res.status(503).json({error:'Notifications indisponibles'});
 if(action==='config'&&req.method==='GET'&&req.headers.origin===origin)return res.json({publicKey:env.VAPID_PUBLIC_KEY});
 const db=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
 if(action==='send'){
  if(req.method!=='POST'||!env.PUSH_ADMIN_TOKEN||!equal(hash(req.headers.authorization||''),hash('Bearer '+env.PUSH_ADMIN_TOKEN)))return res.status(403).end();
  const p=req.body||{};
  if(!categories.includes(p.type)||!validToken(p.id)||typeof p.title!=='string'||!p.title.trim()||p.title.length>120||typeof p.body!=='string'||p.body.length>220||typeof p.url!=='string')return res.status(400).end();
  let url;try{url=new URL(p.url,origin);}catch{return res.status(400).end();}
  if(url.origin!==origin||!/^\/[a-z0-9-]+\/\d{2}\/\d{4}\/$/.test(url.pathname)||url.search||url.hash)return res.status(400).end();
  const claim=await db.from('push_deliveries').insert({publication_id:p.id});
  if(claim.error)return res.status(claim.error.code==='23505'?409:503).end();
  webpush.setVapidDetails(env.VAPID_SUBJECT,env.VAPID_PUBLIC_KEY,env.VAPID_PRIVATE_KEY);
  const {data,error}=await db.from('push_subscriptions').select('id,subscription').contains('categories',[p.type]).limit(100);
  if(error)return res.status(503).end();
  let sent=0,failed=0;
  for(let i=0;i<data.length;i+=5)await Promise.all(data.slice(i,i+5).map(async row=>{
   try{if(!validSubscription(row.subscription))throw Error('invalid');await webpush.sendNotification(row.subscription,JSON.stringify({id:p.id,type:p.type,title:p.title,body:p.body,url:url.href}),{TTL:3600,timeout:5000});sent++;}
   catch(e){failed++;if([404,410].includes(e.statusCode))await db.from('push_subscriptions').delete().eq('id',row.id);}
  }));
  return res.json({sent,failed,limit:100});
 }
 if(req.headers.origin!==origin||!['POST','DELETE'].includes(req.method)||action!=='subscription')return res.status(403).end();
 const {id,token,subscription,categories:chosen}=req.body||{};
 if(!validToken(id)||!validToken(token))return res.status(400).end();
 const secret_hash=hash(token);
 const {data:existing,error}=await db.from('push_subscriptions').select('secret_hash').eq('id',id).maybeSingle();
 if(error)return res.status(503).end();
 if(existing&&!equal(existing.secret_hash,secret_hash))return res.status(403).end();
 if(req.method==='DELETE'){
  if(existing){const r=await db.from('push_subscriptions').delete().eq('id',id).eq('secret_hash',secret_hash);if(r.error)return res.status(503).end();}
  return res.status(204).end();
 }
 if(!validSubscription(subscription)||!Array.isArray(chosen)||!chosen.length||chosen.some(x=>!categories.includes(x)))return res.status(400).end();
 const row={subscription,categories:[...new Set(chosen)],updated_at:new Date().toISOString()};
 const r=existing?await db.from('push_subscriptions').update(row).eq('id',id).eq('secret_hash',secret_hash):await db.from('push_subscriptions').insert({id,secret_hash,...row});
 return r.error?res.status(503).end():res.status(204).end();
}
