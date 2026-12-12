import * as RNFS from '@dr.pogodin/react-native-fs';
import * as SecureStore from 'expo-secure-store';
import type {Chat} from './types';
export const ROOT = `${RNFS.LibraryDirectoryPath}/MaJu`;
export const MODEL_DIR = `${ROOT}/models`;
export async function prepareStorage() {
  // Explicit user request: erase previously generated image files; never erase models/chats.
  for (const folder of ['images', 'cloud']) {
    const path = `${RNFS.LibraryDirectoryPath}/Application Support/MaJuImages/${folder}`;
    if (await RNFS.exists(path)) await RNFS.unlink(path);
  }
  // User explicitly retired XL. Exact paths only: keep the fast model and chats.
  const retiredXL = [
    `${RNFS.LibraryDirectoryPath}/Application Support/MaJuImages/model-realvisxl-5`,
    `${RNFS.CachesDirectoryPath}/maju-xl-2d4973a06f992150c4c52cd7c21c5ad8839b4ad1`,
  ];
  for (const path of retiredXL) if (await RNFS.exists(path)) await RNFS.unlink(path);
  await SecureStore.deleteItemAsync('maju.images.xl.v1');
  await RNFS.mkdir(ROOT, {NSURLIsExcludedFromBackupKey:true, NSFileProtectionKey:'NSFileProtectionCompleteUntilFirstUserAuthentication'});
  await RNFS.mkdir(MODEL_DIR, {NSURLIsExcludedFromBackupKey:true, NSFileProtectionKey:'NSFileProtectionCompleteUntilFirstUserAuthentication'});
  for (const f of await RNFS.readDir(MODEL_DIR)) {
    // Explicit migration approved by the user: delete ONLY the explicitly retired text weights.
    // Never remove chat files, the separate Core ML image model or unknown files.
    const retired = ['Qwen3.5-4B-Q5_K_M.gguf', 'LFM3-1.7B-Heretic-Abliterated-Q4_K_M.gguf', 'Huihui-Qwen3.5-4B-abliterated.i1-IQ3_M.gguf'];
    if(f.isFile() && (f.name.endsWith('.part') || retired.includes(f.name))) await RNFS.unlink(f.path);
  }
}
function validChats(value:unknown): value is Chat[] {
  return Array.isArray(value) && value.every(c => c && typeof c.id==='string' && typeof c.title==='string' && typeof c.updated==='number' && ['private','cloud'].includes(c.mode) && Array.isArray(c.messages) && c.messages.every((m:any)=>typeof m.id==='string' && ['user','assistant'].includes(m.role) && typeof m.content==='string'));
}
export async function readChats():Promise<Chat[]> {
  const files=(await RNFS.readDir(ROOT)).filter(f=>f.name.startsWith('chats-')&&f.name.endsWith('.json')).sort((a,b)=>b.name.localeCompare(a.name));
  for(const f of files){
    try {const value:unknown=JSON.parse(await RNFS.readFile(f.path,'utf8'));if(validChats(value))return value;}catch{}
  }
  if(files.length)throw new Error('Lokaler Chatspeicher ist beschädigt. Dateien bleiben unverändert erhalten.');
  return [];
}
let writes = Promise.resolve();
let sequence=0;
export function writeChats(chats:Chat[]) {
  const text=JSON.stringify(chats);
  const task=writes.catch(()=>{}).then(async()=>{
    const name=`chats-${Date.now()}-${String(sequence++).padStart(6,'0')}`;
    const tmp=`${ROOT}/${name}.tmp`;
    await RNFS.writeFile(tmp,text,{encoding:'utf8',NSFileProtectionKey:'NSFileProtectionCompleteUntilFirstUserAuthentication'});
    // Destination is unique: iOS moveFile does not replace an existing file.
    await RNFS.moveFile(tmp,`${ROOT}/${name}.json`);
    // Retain only the committed snapshot: deleted conversations must not remain in an old backup.
    for(const f of await RNFS.readDir(ROOT)) {
      if(f.name.startsWith('chats-') && f.name!==`${name}.json`)await RNFS.unlink(f.path);
    }
  });
  writes=task; return task;
}
