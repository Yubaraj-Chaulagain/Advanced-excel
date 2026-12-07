import './style.css';
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env;
const configured = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY);
const supabase = configured ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
const msg = (text, error=false) => { $('authMessage').textContent=text; $('authMessage').style.color=error?'#b42318':''; };
$('connection').textContent = navigator.onLine ? 'Online' : 'Offline';
window.addEventListener('online',()=> $('connection').textContent='Online');
window.addEventListener('offline',()=> $('connection').textContent='Offline');

if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));

async function refreshSession(){
  if(!supabase) return;
  const {data:{session}} = await supabase.auth.getSession();
  showSession(session);
}
function showSession(session){
  $('workspace').classList.toggle('hidden',!session);
  $('email').closest('.auth').classList.toggle('hidden',!!session);
  if(session){$('userEmail').textContent=session.user.email||'';$('welcomeTitle').textContent='Your workspace';}
}
$('signIn').onclick=async()=>{
  if(!supabase) return msg('Supabase is not configured. Copy .env.example to .env and add project URL + anon key.',true);
  const {data,error}=await supabase.auth.signInWithPassword({email:$('email').value,password:$('password').value});
  if(error)return msg(error.message,true);msg('Signed in successfully.');showSession(data.session);
};
$('signUp').onclick=async()=>{
  if(!supabase) return msg('Configure Supabase first.',true);
  const {error}=await supabase.auth.signUp({email:$('email').value,password:$('password').value});
  msg(error?error.message:'Signup request sent. Check your email if confirmation is enabled.',!!error);
};
$('signOut').onclick=async()=>{await supabase?.auth.signOut();showSession(null);};
$('uploadPhoto').onclick=async()=>{
  const file=$('photo').files?.[0];
  if(!file)return $('photoMessage').textContent='पहिले फोटो छान्नुहोस्।';
  if(!supabase)return $('photoMessage').textContent='Supabase configuration आवश्यक छ।';
  if(file.size>5*1024*1024)return $('photoMessage').textContent='Starter limit: 5 MB.';
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)return $('photoMessage').textContent='पहिले Login गर्नुहोस्।';
  $('photoMessage').textContent='Uploading…';
  const fd=new FormData();fd.append('image',file);
  const res=await fetch(`${env.VITE_SUPABASE_URL}/functions/v1/upload-image`,{method:'POST',headers:{Authorization:`Bearer ${session.access_token}`,apikey:env.VITE_SUPABASE_ANON_KEY},body:fd});
  const body=await res.json().catch(()=>({error:'Invalid server response'}));
  if(!res.ok)return $('photoMessage').textContent=body.error||'Upload failed.';
  $('profilePhoto').src=body.url;$('profilePhoto').classList.remove('hidden');
  $('photoMessage').textContent='Uploaded. URL: '+body.url;
};
supabase?.auth.onAuthStateChange((_event,session)=>showSession(session));
refreshSession();
