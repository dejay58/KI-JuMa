// Quality-oriented text model for iPhone 16 Pro. Real-device RAM/quality must be verified.
export const MODELS = [
  {id:'quality', label:'Qualität · Abliterated', name:'Huihui Qwen3.5 4B', quant:'i1-Q5_K_M', bytes:3108759104,
   repo:'mradermacher/Huihui-Qwen3.5-4B-abliterated-i1-GGUF', revision:'d9b9a9650c8c52635ab327bb8ceea77bc705e6d7',
   file:'Huihui-Qwen3.5-4B-abliterated.i1-Q5_K_M.gguf',
   sha256:'c91451cb04f87b7e7b0efc2dc649ddbe90a03bd39cf067924137636c5312d489', license:'Apache-2.0'},
] as const;
export type Model = (typeof MODELS)[number];
export const sizeGB = (n:number) => `${(n/1e9).toFixed(2).replace('.', ',')} GB`;
export const modelURL = (m:Model) => `https://huggingface.co/${m.repo}/resolve/${m.revision}/${m.file}`;
