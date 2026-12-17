const CACHE='kazoku-mail-v66-home-colors-clock';
const ASSETS=['./','./index.html','./icon-192.png?v=22','./icon-512.png?v=22','./manifest.webmanifest?v=22','./manifest.webmanifest'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.add(new Request('./index.html',{cache:'reload'}));
  const optionalAssets=ASSETS.filter(url=>url!=='./index.html');
  await Promise.allSettled(optionalAssets.map(url=>cache.add(new Request(url,{cache:'reload'}))));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kazoku-mail-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Reuse the app shell immediately; refresh its bytes in the background.
// Conversation data and external Supabase requests are never cached here.
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin)return;
 const base=new URL('./',self.registration.scope),shell=url.pathname===base.pathname||url.pathname===base.pathname+'index.html';
 const asset=ASSETS.some(path=>new URL(path,self.registration.scope).pathname===url.pathname);
 if(!shell&&!asset)return;
 const key=shell?new URL('./index.html',self.registration.scope).href:request;
 const reload=shell&&(request.cache==='reload'||request.cache==='no-cache');
 const update=fetch(request,shell?{cache:'no-cache'}:undefined).then(async response=>{
  if(response.ok){const cache=await caches.open(CACHE);await cache.put(key,response.clone())}
  return response;
 });
 event.waitUntil(update.catch(()=>{}));
 event.respondWith(caches.open(CACHE).then(async cache=>{
  if(reload){
   const fresh=await update.catch(()=>null);
   if(fresh?.ok)return fresh;
  }
  return (await cache.match(key))||update;
 }).catch(()=>Response.error()));
});


const NAMES={me:'源さん',mother:'母ちゃん',brother:'省ちゃん',yukinon:'ゆきのん'};
self.addEventListener('push',event=>{event.waitUntil((async()=>{let data={};try{data=event.data?.json()||{}}catch{}const count=Math.max(1,Math.min(99999,Math.floor(Number(data.unreadCount)||1)));const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const visible=windows.some(w=>w.visibilityState==='visible');const name=NAMES[data.sender]||'家族';await self.registration.showNotification('家族だより',{body:name+'から新着メール '+count+'件',icon:new URL('./icon-192.png?v=22',self.registration.scope).href,tag:'kazoku-unread',renotify:true,silent:visible,data:{to:NAMES[data.sender]?data.sender:null},timestamp:Date.now()});try{await self.navigator.setAppBadge?.(count)}catch{}windows.forEach(w=>w.postMessage({type:'KAZOKU_PUSH'}))})())});
self.addEventListener('message',event=>{if(event.data?.type!=='KAZOKU_UNREAD')return;event.waitUntil((async()=>{const count=Math.max(0,Number(event.data.count)||0);try{if(count)await self.navigator.setAppBadge?.(count);else await self.navigator.clearAppBadge?.()}catch{}if(!count){const notifications=await self.registration.getNotifications({tag:'kazoku-unread'});notifications.forEach(n=>n.close())}})())});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const to=event.notification.data?.to;const url=new URL('./',self.registration.scope);if(NAMES[to])url.searchParams.set('to',to);const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const existing=windows.find(w=>w.url.startsWith(self.registration.scope));if(existing){await existing.focus();existing.postMessage({type:'KAZOKU_OPEN',to});return}await self.clients.openWindow(url.href)})())});
