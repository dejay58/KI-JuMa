// Counts only the two known generated-image directories. Never visits model/chat paths.
function imageFolders(library){return ['images','cloud'].map(name=>`${library}/Application Support/MaJuImages/${name}`)}
async function inspect(fs,library){
 let files=0,bytes=0;
 async function walk(path){
  if(!await fs.exists(path))return;
  const entries=await fs.readDir(path);
  for(const entry of entries){
   if(typeof entry.path!=='string'||!entry.path.startsWith(path+'/')||entry.path.slice(path.length+1).includes('/'))throw new Error('Unerwarteter Pfad bei Bildspeicherprüfung.');
   if(entry.isDirectory())await walk(entry.path);
   else if(entry.isFile()){
    const size=Number(entry.size);
    if(!Number.isFinite(size)||size<0)throw new Error('Dateigröße konnte nicht geprüft werden.');
    files++;bytes+=size;
   }else throw new Error('Unbekannter Dateityp im Bildordner; keine vollständige Prüfung möglich.');
  }
 }
 for(const folder of imageFolders(library))await walk(folder);
 return {files,bytes,checkedAt:Date.now(),folders:imageFolders(library)};
}
async function purge(fs,library){
 for(const path of imageFolders(library))if(await fs.exists(path))await fs.unlink(path);
 const result=await inspect(fs,library);
 if(result.files!==0)throw new Error('Nach dem Löschen wurden weiterhin Bilddateien gefunden.');
 return result;
}
module.exports={inspect,purge,imageFolders};
