/* Talks to the locked script inside the Sheet. This file knows the script's address, never the Sheet's. */
const Data=(()=>{
 const S='costco-purchases.session',K='costco-purchases.saved',get=k=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
 let session=get(S);
 const settings=fetch('data/settings.json').then(r=>r.json()),fail=code=>Object.assign(new Error(code),{code});
 async function post(body){
  const {api}=await settings;if(!api)throw fail('setup');let r;
  try{r=await (await fetch(api,{method:'POST',body:JSON.stringify(body),redirect:'follow',credentials:'omit',referrerPolicy:'no-referrer'})).json()}catch{throw fail('network')}
  if(!r.ok)throw fail(r.error||'server');return r}
 async function call(body){try{return await post({...body,session})}catch(e){if(e.code==='signin')signOut();throw e}}
 function signOut(){session=null;set(S,null);set(K,null);try{window.google?.accounts.id.disableAutoSelect()}catch{}}
 const gsi=()=>new Promise((ok,no)=>{if(window.google?.accounts)return ok();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=ok;s.onerror=()=>no(fail('network'));document.head.append(s)});
 async function button(box,done,say){
  const {clientId}=await settings;if(!clientId)return say('This app is not connected yet. Follow backend/SETUP.md.');
  try{await gsi()}catch{return say("Google sign-in couldn't load. Check your connection and reload.")}
  google.accounts.id.initialize({client_id:clientId,callback:async({credential})=>{say('Checking…');
   try{session=(await post({action:'signin',idToken:credential})).session;set(S,session);say('');done()}
   catch(e){say(e.code==='denied'?"This Google account isn't on the owner's list. Try another account.":"Sign-in didn't work. Try again.")}}});
  box.textContent='';google.accounts.id.renderButton(box,{theme:'outline',size:'large',text:'signin_with'})}
 return{call,signOut,button,signedIn:()=>!!session,
  saved(){try{return JSON.parse(get(K))}catch{return null}},
  async latest(){const{tabs,hide}=await call({action:'data'});set(K,JSON.stringify({tabs,hide}));return{tabs,hide}}}
})();
