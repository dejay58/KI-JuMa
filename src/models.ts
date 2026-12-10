export const MODELS = [
  {id:'light', label:'Leicht', name:'LFM3 1.7B', quant:'Q4_K_M', bytes:1099627040,
   repo:'Vortecks/LFM3-1.7B-Heretic-Abliterated-GGUF', revision:'d41a069845366e4770c12c104c1dff19ce7fe853',
   file:'LFM3-1.7B-Heretic-Abliterated-Q4_K_M.gguf',
   sha256:'b145feb7fcc28fd0b4d0c2ef10a0f9ba4cbde17920ef2eb717afc8e8c6209e25', license:'LFM Open License v1.0'},
  {id:'strong', label:'Stark', name:'Huihui Qwen3.5 4B', quant:'i1-IQ3_M', bytes:2163187264,
   repo:'mradermacher/Huihui-Qwen3.5-4B-abliterated-i1-GGUF', revision:'d9b9a9650c8c52635ab327bb8ceea77bc705e6d7',
   file:'Huihui-Qwen3.5-4B-abliterated.i1-IQ3_M.gguf',
   sha256:'d061a1a8880f5156c7f5856556ebb2df4c95b7185a6d969b29a78068db473291', license:'Apache-2.0'},
] as const;
export type Model = (typeof MODELS)[number];
export const sizeGB = (n:number) => `${(n/1e9).toFixed(2).replace('.', ',')} GB`;
export const modelURL = (m:Model) => `https://huggingface.co/${m.repo}/resolve/${m.revision}/${m.file}`;
