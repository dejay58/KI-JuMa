import * as RNFS from '@dr.pogodin/react-native-fs';
import {MODEL_DIR} from './storage';
import {type Model, modelURL} from './models';
export const pathFor=(m:Model)=>`${MODEL_DIR}/${m.file}`;
let job:number|undefined;
export function cancelDownload(){if(job!==undefined)RNFS.stopDownload(job)}
export async function available(m:Model){
  const p=pathFor(m);
  return await RNFS.exists(p) && Number((await RNFS.stat(p)).size)===m.bytes;
}
export async function verify(m:Model){
  if(!await available(m))throw new Error('Modell fehlt oder hat die falsche Größe.');
  if(await RNFS.hash(pathFor(m),'sha256')!==m.sha256)throw new Error('Prüfsumme falsch. Modell löschen und erneut herunterladen.');
}
export async function remove(m:Model){if(await RNFS.exists(pathFor(m)))await RNFS.unlink(pathFor(m))}
export async function download(m:Model,onProgress:(n:number)=>void,onVerify:()=>void){
  if(job!==undefined)throw new Error('Es läuft bereits ein Download.');
  const free=await RNFS.getFSInfo();
  if(free.freeSpace<m.bytes+700e6)throw new Error('Nicht genug freier Speicher. Bitte zusätzlich 700 MB Reserve freihalten.');
  const temp=pathFor(m)+'.part';
  try {
    if(await RNFS.exists(temp))await RNFS.unlink(temp);
    const task=RNFS.downloadFile({fromUrl:modelURL(m),toFile:temp,background:false,cacheable:false,progressInterval:200,readTimeout:60000,
      progress:r=>onProgress(Math.min(1,r.bytesWritten/m.bytes))});
    job=task.jobId;
    const result=await task.promise;
    if(result.statusCode!==200 || result.bytesWritten!==m.bytes)throw new Error('Download unvollständig oder Serverfehler. Bitte erneut versuchen.');
    onVerify();
    if(await RNFS.hash(temp,'sha256')!==m.sha256)throw new Error('Integritätsprüfung fehlgeschlagen. Datei wird verworfen.');
    if(await RNFS.exists(pathFor(m)))await RNFS.unlink(pathFor(m));
    await RNFS.moveFile(temp,pathFor(m));
  } finally {
    job=undefined;
    if(await RNFS.exists(temp))await RNFS.unlink(temp);
  }
}
