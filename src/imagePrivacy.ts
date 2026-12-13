import * as FS from '@dr.pogodin/react-native-fs';
export type ImagePrivacyReport={files:number;bytes:number;checkedAt:number;folders:string[]};
const core=require('./imagePrivacy.cjs') as {
 inspect:(fs:typeof FS,library:string)=>Promise<ImagePrivacyReport>;
 purge:(fs:typeof FS,library:string)=>Promise<ImagePrivacyReport>;
};
function libraryPath():string{
 const path=FS.LibraryDirectoryPath;
 if(!path||!path.startsWith('/'))throw new Error('iOS-App-Speicherpfad nicht verfügbar. Prüfung nicht möglich.');
 return path;
}
export const inspectImageStorage=async()=>core.inspect(FS,libraryPath());
export const purgeImageStorage=async()=>core.purge(FS,libraryPath());
