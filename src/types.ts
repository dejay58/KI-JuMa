export type Mode = 'private' | 'cloud';
export type Message = {id:string; role:'user'|'assistant'; content:string};
export type Chat = {id:string; mode:Mode; title:string; updated:number; messages:Message[]};
export const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
export const makeChat = (mode:Mode):Chat => ({id:uid(),mode,title:'Neues Gespräch',updated:Date.now(),messages:[]});
