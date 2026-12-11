// Quality-oriented text model for iPhone 16 Pro. Real-device RAM/quality must be verified.
export const MODELS = [
  {id:'quality', label:'Qualität', name:'Qwen3.5 4B', quant:'Q5_K_M', bytes:3143656608,
   repo:'unsloth/Qwen3.5-4B-GGUF', revision:'e87f176479d0855a907a41277aca2f8ee7a09523',
   file:'Qwen3.5-4B-Q5_K_M.gguf',
   sha256:'8814232b85594dcd46c50e5b8b29324a7efe9e746edbe8a3d1df3d3fce7aad39', license:'Apache-2.0'},
] as const;
export type Model = (typeof MODELS)[number];
export const sizeGB = (n:number) => `${(n/1e9).toFixed(2).replace('.', ',')} GB`;
export const modelURL = (m:Model) => `https://huggingface.co/${m.repo}/resolve/${m.revision}/${m.file}`;
