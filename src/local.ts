import {initLlama, type LlamaContext} from 'llama.rn';
import {pathFor,verify} from './download';
import type {Model} from './models';
import type {Message} from './types';
let context:LlamaContext|undefined;
let active:string|undefined;
let cancelled=false;
const SYSTEM={role:'system' as const,content:'Du bist MaJu, ein persönlicher Assistent. Antworte klar und in der Sprache des Nutzers. Gib Unsicherheit ehrlich an.'};
export async function releaseLocal(){
  const c=context; context=undefined;active=undefined;
  if(c){await c.stopCompletion();await c.release()}
}
export async function loadLocal(m:Model){
  if(context && active===m.id)return {gpu:context.gpu};
  await releaseLocal();
  await verify(m);
  context=await initLlama({model:pathFor(m),n_ctx:8192,n_batch:128,n_ubatch:128,n_threads:4,n_gpu_layers:99,use_mmap:true,use_mlock:false});
  active=m.id;
  return {gpu:context.gpu};
}
export function stopLocal(){cancelled=true;return context?.stopCompletion()}
export async function answerLocal(messages:Message[],onText:(text:string)=>void,onTrim:()=>void){
  const c=context;if(!c)throw new Error('Bitte zuerst ein lokales Modell laden.');
  cancelled=false;
  const input=messages.filter(m=>m.content.trim()).map(({role,content})=>({role,content}));
  const {fitHistory}=require('./budget.cjs') as {fitHistory:(h:typeof input,count:(h:typeof input)=>Promise<number>,budget:number,stop:()=>boolean)=>Promise<{history:typeof input;trimmed:boolean}>};
  const {history,trimmed}=await fitHistory(input,async h=>{
    const formatted=await c.getFormattedChat([SYSTEM,...h],null,{jinja:true,enable_thinking:false});
    return (await c.tokenize(formatted.prompt)).tokens.length;
  },8192-5000-192,()=>cancelled);
  if(trimmed)onTrim();
  if(cancelled)return;
  let text='';
  const result=await c.completion({messages:[SYSTEM,...history],jinja:true,chat_template_kwargs:{enable_thinking:false},n_predict:5000,temperature:0.7},data=>{
    text+=data.token;onText(text);
  });
  if(!text && result.text)onText(result.text);
}
