import * as SecureStore from 'expo-secure-store';
import type {Message} from './types';
const {createSSE}=require('./sse.cjs') as {createSSE:(cb:(data:string)=>void)=>{push:(s:string)=>void;finish:()=>void}};
const BASE='https://api.arena.ai/v1';
const KEY='maju.arena.key';
export async function readKey(){return (await SecureStore.getItemAsync(KEY))||''}
export async function saveKey(key:string){
  if(!key.trim())return SecureStore.deleteItemAsync(KEY);
  await SecureStore.setItemAsync(KEY,key.trim(),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
}
export async function getModels(key:string):Promise<string[]>{
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000);
  try{
    const r=await fetch(`${BASE}/models`,{headers:{Authorization:`Bearer ${key}`},signal:controller.signal});
    if(!r.ok)throw new Error(`Arena-Modellliste: HTTP ${r.status}. Schlüssel und Guthaben prüfen.`);
    const j=await r.json();return (j.data||[]).map((m:any)=>m.id).filter((id:unknown):id is string=>typeof id==='string');
  }finally{clearTimeout(timeout)}
}
let xhr:XMLHttpRequest|undefined;
export function stopCloud(){xhr?.abort()}
export async function answerCloud(key:string,model:string,messages:Message[],onText:(s:string)=>void){
  if(!key||!model)throw new Error('Bitte Arena-Schlüssel und ein verfügbares Modell einrichten.');
  // XHR incremental responseText avoids depending on unsupported RN fetch ReadableStreams.
  return new Promise<void>((resolve,reject)=>{
    const request=new XMLHttpRequest();xhr=request;
    let offset=0,text='',done=false,failed=false;
    const fail=(e:Error)=>{if(failed)return;failed=true;reject(e);request.abort()};
    const decoder=createSSE(data=>{
      if(data==='[DONE]'){done=true;return}
      try{
        const event=JSON.parse(data);
        if(event.error){fail(new Error('Arena hat die Anfrage abgelehnt. Bitte Modell und Guthaben prüfen.'));return}
        const delta=event.choices?.[0]?.delta?.content;
        if(typeof delta==='string'){text+=delta;onText(text)}
        if(event.choices?.[0]?.finish_reason)done=true;
      }catch{fail(new Error('Ungültiger Arena-Datenstrom.'))}
    });
    const consume=()=>{const next=request.responseText||'';decoder.push(next.slice(offset));offset=next.length};
    request.open('POST',`${BASE}/chat/completions`);
    request.setRequestHeader('Authorization',`Bearer ${key}`);
    request.setRequestHeader('Content-Type','application/json');
    request.setRequestHeader('Accept','text/event-stream');
    request.timeout=600000;
    request.onprogress=()=>{if(request.status===200)consume()};
    request.onload=()=>{
      if(request.status!==200){reject(new Error(`Arena: HTTP ${request.status}. Schlüssel, Modell, Limits und Guthaben prüfen.`));return}
      consume();decoder.finish();
      if(failed)return;
      if(!done)reject(new Error('Cloud-Verbindung vor Abschluss unterbrochen. Teilantwort bleibt erhalten.'));
      else resolve();
    };
    request.onerror=()=>reject(new Error('Arena ist nicht erreichbar. Privat-Modus bleibt unabhängig nutzbar.'));
    request.ontimeout=()=>reject(new Error('Arena-Zeitlimit erreicht.'));
    request.onabort=()=>resolve();
    request.onloadend=()=>{if(xhr===request)xhr=undefined};
    request.send(JSON.stringify({model,messages:messages.map(({role,content})=>({role,content})),stream:true,max_tokens:5000}));
  });
}
