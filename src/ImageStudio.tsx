import {XL} from './xlManifest';
import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,Image,Keyboard,KeyboardAvoidingView,Linking,NativeEventEmitter,NativeModules,Platform,Pressable,ScrollView,Share,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import * as FS from '@dr.pogodin/react-native-fs';
import * as SecureStore from 'expo-secure-store';
const engine=NativeModules.MaJuImages as {statusXL:()=>Promise<boolean>;installXL:(p:string)=>Promise<boolean>;removeXL:()=>Promise<boolean>;generateXL:(p:string,n:string,steps:number,guidance:number,seed:string)=>Promise<string>;status:()=>Promise<boolean>;install:(p:string)=>Promise<boolean>;generate:(p:string,n:string,steps:number,guidance:number,seed:string)=>Promise<string>;cancel:()=>void;remove:()=>Promise<boolean>}|undefined;
const MODEL_URL='https://huggingface.co/darkmaniac7/TokForge-RealisticVision-5.1-CoreML-6bit/resolve/ed55e30907cca99fa89521d24a00612688fe3af2/RealisticVision-5.1_palettized_split_einsum_v2_compiled.zip';
const MODEL_BYTES=916522756;
const MODEL_PAGE='https://huggingface.co/darkmaniac7/TokForge-RealisticVision-5.1-CoreML-6bit';
const LOCAL_SETTINGS='maju.images.realisticvision.v1';
const SETTINGS='maju.images.settings.v1',KEY='maju.images.key.v1';
export default function ImageStudio({onClose}:{onClose:()=>void}){
 const [quality,setQuality]=useState<'fast'|'xl'>('fast'),[installedXL,setInstalledXL]=useState(false);
 const [steps,setSteps]=useState(30),[guidance,setGuidance]=useState(7),[seed,setSeed]=useState('');
 const [mode,setMode]=useState<'offline'|'cloud'>('offline'),[prompt,setPrompt]=useState(''),[negative,setNegative]=useState('blurry, low quality, distorted face, deformed, extra limbs, watermark, text');
 const [installed,setInstalled]=useState(false),[busy,setBusy]=useState(''),[image,setImage]=useState(''),[error,setError]=useState('');
 const [endpoint,setEndpoint]=useState(''),[model,setModel]=useState(''),[key,setKey]=useState(''),[loaded,setLoaded]=useState(false);
 const running=useRef(false),download=useRef<number|undefined>(undefined),abort=useRef<AbortController|undefined>(undefined),cancelled=useRef(false),mounted=useRef(true);
 const fail=(e:unknown)=>{if(mounted.current)setError(e instanceof Error?e.message:String(e))};
 const stop=()=>{cancelled.current=true;if(download.current!==undefined)FS.stopDownload(download.current);abort.current?.abort();engine?.cancel()};
 useEffect(()=>{
  mounted.current=true;
  let subscription:{remove:()=>void}|undefined;
  if(engine)subscription=new NativeEventEmitter(NativeModules.MaJuImages).addListener('MaJuImageProgress',(text:string)=>{if(mounted.current)setBusy(text)});
  void (async()=>{try{
   const [settings,k,ok,xlOk]=await Promise.all([SecureStore.getItemAsync(SETTINGS),SecureStore.getItemAsync(KEY),engine?.status()||Promise.resolve(false),engine?.statusXL()||Promise.resolve(false)]);
   if(!mounted.current)return;
   if(settings){const parsed=JSON.parse(settings);setEndpoint(parsed.endpoint||'');setModel(parsed.model||'')}
   const savedLocal=await SecureStore.getItemAsync(LOCAL_SETTINGS);
   if(!mounted.current)return;
   if(savedLocal){const local=JSON.parse(savedLocal);if(Number.isInteger(local.steps)&&local.steps>=10&&local.steps<=60)setSteps(local.steps);if(Number.isFinite(local.guidance)&&local.guidance>=1&&local.guidance<=12)setGuidance(local.guidance);if(typeof local.seed==='string'&&(!local.seed||(/^\d+$/.test(local.seed)&&Number(local.seed)<=4294967295)))setSeed(local.seed);if(typeof local.negative==='string')setNegative(local.negative.slice(0,2000))}
   setKey(k||'');setInstalled(ok);setInstalledXL(xlOk);setLoaded(true);
  }catch(e){fail(e)}})();
  const app=AppState.addEventListener('change',s=>{if(s!=='active')stop()});
  return()=>{mounted.current=false;stop();subscription?.remove();app.remove()};
 },[]);
 const execute=async(task:()=>Promise<void>)=>{
  if(running.current)return;running.current=true;cancelled.current=false;setError('');
  try{await task()}catch(e){fail(e)}finally{running.current=false;download.current=undefined;abort.current=undefined;if(mounted.current)setBusy('')}
 };
 const installFast=()=>Alert.alert('Offline-Bildmodell herunterladen?', 'Download: ca. 917 MB. Bitte mindestens 6 GB freien Speicher und WLAN verwenden. Modell: Realistic Vision 5.1, 6-Bit Core ML (Basis SD 1.5). Die Modelllizenz (CreativeML Open RAIL-M) und Nutzungsbeschränkungen gelten. Erst nach Download und SHA-256-Prüfung wird installiert.',[
  {text:'Abbrechen',style:'cancel'},
  {text:'Lizenz ansehen',onPress:()=>void Linking.openURL(MODEL_PAGE)},
  {text:'Akzeptieren & laden',onPress:()=>void execute(async()=>{
   if(!engine)throw new Error('Native Bildengine fehlt in diesem Build.');
   const space=await FS.getFSInfo();if(space.freeSpace<6_000_000_000)throw new Error('Mindestens 6 GB freier Speicher erforderlich.');
   const path=FS.CachesDirectoryPath+'/maju-image-model.zip';
   try{
    if(await FS.exists(path))await FS.unlink(path);
    setBusy('Bildmodell herunterladen · 0 %');
    const job=FS.downloadFile({fromUrl:MODEL_URL,toFile:path,background:false,progressInterval:500,progress:x=>{if(mounted.current)setBusy(`Bildmodell herunterladen · ${Math.min(100,Math.round(x.bytesWritten/MODEL_BYTES*100))} %`)}});
    download.current=job.jobId;const result=await job.promise;download.current=undefined;
    if(cancelled.current)throw new Error('Download abgebrochen.');
    if(result.statusCode!==200||result.bytesWritten!==MODEL_BYTES)throw new Error('Modelldownload unvollständig. Bitte erneut versuchen.');
    await engine.install(path);setInstalled(true);
   }finally{if(await FS.exists(path))await FS.unlink(path)}
  })}
 ]);
 const chooseQuality=(next:'fast'|'xl')=>void execute(async()=>{
  setBusy('Bildeinstellungen laden …');
  const raw=await SecureStore.getItemAsync(next==='xl'?'maju.images.xl.v1':LOCAL_SETTINGS);
  const saved=raw?JSON.parse(raw):{};
  setSteps(Number.isInteger(saved.steps)&&saved.steps>=10&&saved.steps<=60?saved.steps:30);
  setGuidance(Number.isFinite(saved.guidance)&&saved.guidance>=1&&saved.guidance<=12?saved.guidance:next==='xl'?5.5:7);
  setSeed(typeof saved.seed==='string'?saved.seed:'');
  setNegative(typeof saved.negative==='string'?saved.negative:'blurry, low quality, distorted face, deformed, extra limbs, watermark, text');
  setQuality(next);
 });
 const installXL=()=>Alert.alert('Qualität · XL herunterladen?', 'RealVisXL 5.0, 768 × 768, ca. 2,78 GB Download. Mindestens 5 GB freien Speicher bereitstellen. Experimentell auf dem iPhone 16 Pro: längere Wartezeit, Wärme und Speicherabbrüche möglich. Das schnelle Modell bleibt erhalten. Die CreativeML OpenRAIL++-M-Lizenz gilt.',[
  {text:'Abbrechen',style:'cancel'},
  {text:'Modell & Lizenz',onPress:()=>void Linking.openURL('https://huggingface.co/'+XL.repo)},
  {text:'Akzeptieren & laden',onPress:()=>void execute(async()=>{
   if(!engine)throw new Error('Native Engine fehlt.');
   if((await FS.getFSInfo()).freeSpace<5_000_000_000)throw new Error('Für XL mindestens 5 GB freien Speicher bereitstellen.');
   const staging=FS.CachesDirectoryPath+'/maju-xl-'+XL.revision;
   await FS.mkdir(staging,{NSURLIsExcludedFromBackupKey:true});
   let completed=0;
   for(const file of XL.files){
    if(cancelled.current)throw new Error('Abgebrochen. Geprüfte Teildateien bleiben für den nächsten Versuch erhalten.');
    const path=staging+'/'+file.path;
    await FS.mkdir(path.slice(0,path.lastIndexOf('/')));
    if(await FS.exists(path)){
     if(Number((await FS.stat(path)).size)===file.bytes&&await FS.hash(path,'sha256')===file.sha256){completed+=file.bytes;continue}
     await FS.unlink(path);
    }
    const job=FS.downloadFile({fromUrl:'https://huggingface.co/'+XL.repo+'/resolve/'+XL.revision+'/'+file.path,toFile:path,background:false,cacheable:false,readTimeout:120000,progressInterval:500,progress:x=>{if(mounted.current)setBusy(`XL herunterladen · ${Math.min(100,Math.round((completed+x.bytesWritten)/XL.bytes*100))} %`)}});
    download.current=job.jobId;const result=await job.promise;download.current=undefined;
    if(cancelled.current)throw new Error('Download abgebrochen.');
    if(result.statusCode!==200||result.bytesWritten!==file.bytes||await FS.hash(path,'sha256')!==file.sha256){if(await FS.exists(path))await FS.unlink(path);throw new Error('XL-Dateiprüfung fehlgeschlagen: '+file.path)}
    completed+=file.bytes;
   }
   if(cancelled.current)throw new Error('Abgebrochen.');
   setBusy('XL-Modell nativ prüfen und installieren …');await engine.installXL(staging);setInstalledXL(true);
  })}
 ]);
 const install=()=>quality==='xl'?installXL():installFast();
 const currentInstalled=quality==='xl'?installedXL:installed;
 const save=async()=>{
  const value=endpoint.trim();if(value){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw new Error('HTTPS-Basis-URL ohne Zugangsdaten, Query oder Fragment eingeben, z. B. https://anbieter.example/v1.');}
  await SecureStore.setItemAsync(SETTINGS,JSON.stringify({endpoint:value,model:model.trim()}));
  if(key.trim())await SecureStore.setItemAsync(KEY,key.trim(),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});else await SecureStore.deleteItemAsync(KEY);
 };
 const generate=()=>{
  Keyboard.dismiss();
  if(!prompt.trim())return;
  const run=()=>void execute(async()=>{
   setBusy('Bildauftrag vorbereiten …');
   if(mode==='offline'){
    if(!engine)throw new Error('Native Bildengine fehlt.');
    if(Number.parseInt(String(Platform.Version),10)<17)throw new Error('Offline-Bilder benötigen iOS 17 oder neuer.');
    if(seed&&(!/^\d+$/.test(seed)||Number(seed)>4294967295))throw new Error('Seed muss leer oder eine ganze Zahl von 0 bis 4294967295 sein.');
    await SecureStore.setItemAsync(quality==='xl'?'maju.images.xl.v1':LOCAL_SETTINGS,JSON.stringify({steps,guidance,seed,negative}));
    setImage(quality==='xl'?await engine.generateXL(prompt.trim(),negative.trim(),steps,guidance,seed):await engine.generate(prompt.trim(),negative.trim(),steps,guidance,seed));
   }else{
    await save();if(!endpoint.trim()||!model.trim()||!key.trim())throw new Error('Bilddienst-URL, Modell und API-Schlüssel ausfüllen.');
    const controller=new AbortController();abort.current=controller;
    const timer=setTimeout(()=>controller.abort(),600000);
    try{
     setBusy('Cloud-Bild entsteht · Anbieterregeln und Kosten gelten …');
     const response=await fetch(endpoint.trim().replace(/\/+$/,'')+'/images/generations',{method:'POST',signal:controller.signal,headers:{Authorization:`Bearer ${key.trim()}`,'Content-Type':'application/json'},body:JSON.stringify({model:model.trim(),prompt:prompt.trim(),n:1,size:'512x512',response_format:'b64_json'})});
     if(!response.ok)throw new Error(`Bilddienst: HTTP ${response.status}. API-Kompatibilität, Modell, Guthaben und Regeln prüfen.`);
     const result=await response.json();const b64=result.data?.[0]?.b64_json;
     if(typeof b64!=='string'||b64.length>40_000_000||!/^iVBORw0KGgo[A-Za-z0-9+/=\r\n]*$/.test(b64))throw new Error('Der Dienst muss ein PNG als data[0].b64_json liefern. URL-only-/andere Bildformate werden noch nicht unterstützt.');
     if(cancelled.current)throw new Error('Abgebrochen.');
     const folder=FS.LibraryDirectoryPath+'/Application Support/MaJuImages/cloud';await FS.mkdir(folder,{NSURLIsExcludedFromBackupKey:true});
     const path=folder+'/'+Date.now()+'.png';await FS.writeFile(path,b64,'base64');setImage('file://'+path);
    }finally{clearTimeout(timer)}
   }
  });
  if(mode==='cloud')Alert.alert('An Bilddienst senden?',`Nur dieser Bildprompt wird an ${endpoint.trim()||'deinen Anbieter'} gesendet. Keine Chats. Es können Kosten entstehen. Ein Abbruch garantiert keine Kostenerstattung.`,[{text:'Abbrechen',style:'cancel'},{text:'Senden',onPress:run}]);else run();
 };
 const button=(title:string,action:()=>void,disabled=false)=><Pressable accessibilityRole="button" disabled={disabled} onPress={action} style={[s.button,disabled&&{opacity:.4}]}><Text style={s.buttonText}>{title}</Text></Pressable>;
 return <SafeAreaView style={s.page}><View style={s.header}><Text style={s.title}>Deine Bilder.</Text>{button('Schließen',onClose,!!busy)}</View><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView style={{flex:1}} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'}>
 <Text style={s.note}>Realistic Vision 5.1 · neuer Fotorealismus-Kandidat fürs iPhone 16 Pro; Bildqualität und Stabilität noch nicht auf deinem Gerät bestätigt. Der Chat ist währenddessen entladen. Kein automatischer Cloud-Fallback.</Text>
 <View style={s.row}>{button(mode==='offline'?'● Offline':'Offline',()=>setMode('offline'),!!busy)}{button(mode==='cloud'?'● Cloud':'Cloud',()=>setMode('cloud'),!!busy)}</View>
 {mode==='offline'?<><View style={s.row}>{button(quality==='fast'?'● Schnell':'Schnell',()=>chooseQuality('fast'),!!busy)}{button(quality==='xl'?'● Qualität · XL':'Qualität · XL',()=>chooseQuality('xl'),!!busy)}</View><Text style={s.label}>{quality==='xl'?'REALVISXL 5.0 · EXPERIMENTELL · 768 × 768':'REALISTIC VISION 5.1 · 512 × 512'}</Text><Text style={s.note}>{steps} Schritte · Download {quality==='xl'?'ca. 2,78 GB':'ca. 917 MB'} · Porträts zunächst als einzelne Person mit klar beschriebenem Licht und Hintergrund testen. App geöffnet lassen. Keine zusätzliche App-Inhaltsfilterung; Modelllizenz gilt.</Text>{!engine&&<Text style={s.error}>Native Engine fehlt. Dies benötigt einen neuen iOS-Build, nicht Expo Go.</Text>}{quality==='xl'&&<Text style={s.note}>XL lädt zwei Textencoder und größere Modellkomponenten nacheinander. Kein gleichzeitiges Laden des schnellen Modells. Noch kein Gerätetest; iOS kann die App bei Speichermangel beenden. Kein Inpainting enthalten.</Text>}{button(currentInstalled?'Gewähltes Bildmodell installiert':'Gewähltes Bildmodell herunterladen',install,!!busy||currentInstalled||!loaded||!engine)}{currentInstalled&&button('Bildmodell vom Gerät löschen',()=>Alert.alert('Bildmodell löschen?','Erzeugte Bilder bleiben erhalten.',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>void execute(async()=>{setBusy('Bildmodell löschen …');if(quality==='xl'){await engine?.removeXL();setInstalledXL(false)}else{await engine?.remove();setInstalled(false)}})}]),!!busy)}</>:<>
 <Text style={s.note}>Separater OpenAI-kompatibler Bilddienst. Erwartet POST /images/generations mit PNG-Base64-Antwort. Nicht jeder Anbieter unterstützt dies. Keine Garantie ungefilterter Ausgaben.</Text>
 <Text style={s.label}>HTTPS-BASIS-URL (INKL. /v1, FALLS NÖTIG)</Text><TextInput editable={!busy} style={s.input} value={endpoint} onChangeText={setEndpoint} autoCapitalize="none" autoCorrect={false} placeholder="https://anbieter.example/v1"/>
 <Text style={s.label}>BILDMODELL-ID</Text><TextInput editable={!busy} style={s.input} value={model} onChangeText={setModel} autoCapitalize="none" autoCorrect={false}/>
 <Text style={s.label}>API-SCHLÜSSEL · NUR AUF DIESEM GERÄT</Text><TextInput editable={!busy} style={s.input} value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" autoCorrect={false}/>
 {button('Zugang sicher speichern',()=>void execute(async()=>{setBusy('Speichern …');await save()}),!!busy||!loaded)}
 {button('Gespeicherten Bildschlüssel entfernen',()=>void execute(async()=>{setBusy('Entfernen …');await SecureStore.deleteItemAsync(KEY);setKey('')}),!!busy)}
 </>}
 {mode==='offline'&&<View style={{marginTop:16,padding:15,borderWidth:1,borderColor:'#dce2d4',borderRadius:14}}>
 <Text style={s.label}>QUALITÄT · STARTPROFIL IPHONE 16 PRO</Text>
 <Text style={s.note}>30 Schritte / Prompt-Stärke {quality==='xl'?'5,5':'7'} sind der Ausgangspunkt, nicht auf deinem Gerät gemessen. 20 ist schneller, 40 kann mehr Details bringen. Sehr viele Schritte können wenig verbessern. Auflösung: {quality==='xl'?'768 × 768':'512 × 512'} durch das gewählte Modell festgelegt.</Text>
 <Text style={s.label}>SCHRITTE: {steps}</Text>
 <View style={s.row}>{button('− 5',()=>setSteps(v=>Math.max(10,v-5)),!!busy||steps<=10)}{button('+ 5',()=>setSteps(v=>Math.min(60,v+5)),!!busy||steps>=60)}</View>
 <Text style={s.label}>PROMPT-STÄRKE (CFG): {guidance.toFixed(1)}</Text>
 <Text style={s.note}>Niedriger: freier/weicher. Höher: folgt dem Prompt stärker, kann aber harte Farben und Artefakte erzeugen.</Text>
 <View style={s.row}>{button('− 0,5',()=>setGuidance(v=>Math.max(1,v-.5)),!!busy||guidance<=1)}{button('+ 0,5',()=>setGuidance(v=>Math.min(12,v+.5)),!!busy||guidance>=12)}</View>
 <Text style={s.label}>SEED · LEER = ZUFÄLLIG</Text>
 <TextInput accessibilityLabel="Bild Seed" editable={!busy} style={s.input} value={seed} onChangeText={v=>setSeed(v.replace(/[^0-9]/g,''))} keyboardType="number-pad" maxLength={10} placeholder="Zufälliges Bild bei jedem Auftrag"/>
 <Text style={s.note}>Mit festem Seed und gleichem Prompt lassen sich Einstellungen besser vergleichen. Änderungen werden beim Erzeugen auf diesem Gerät gespeichert.</Text>
 {button('iPhone-16-Pro-Startwerte',()=>{setSteps(30);setGuidance(quality==='xl'?5.5:7);setSeed('');setNegative('blurry, low quality, distorted face, deformed, extra limbs, watermark, text')},!!busy)}
 </View>}
 <Text style={s.label}>WAS SOLL AUF DEM BILD ZU SEHEN SEIN?</Text><TextInput editable={!busy} multiline style={[s.input,{minHeight:105}]} value={prompt} onChangeText={setPrompt} maxLength={4000} placeholder="A quiet mountain lake at sunrise, watercolor …"/>
 {mode==='offline'&&<><Text style={s.label}>NEGATIV-PROMPT (OPTIONAL)</Text><TextInput editable={!busy} style={s.input} value={negative} onChangeText={setNegative} maxLength={2000} placeholder="blurry, low quality"/></>}

 {!!busy&&<><ActivityIndicator color="#355c49"/><Text accessibilityLiveRegion="polite" style={s.note}>{busy}</Text>{button('Abbrechen',stop)}</>}
 {!!error&&<Text selectable style={s.error}>{error}</Text>}
 {!!image&&<><Image accessibilityLabel="Erzeugtes Bild" source={{uri:image}} style={s.image} resizeMode="contain"/>{button('Bild teilen / sichern',()=>void Share.share({url:image}).catch(fail),!!busy)}<Text style={s.note}>Das Bild liegt im privaten App-Speicher. Über Teilen kannst du es sichern. Keine automatische Foto-Berechtigung.</Text></>}
 </ScrollView><View style={s.footer}>
 <Pressable accessibilityRole="button" accessibilityLabel="Tastatur schließen" onPress={()=>Keyboard.dismiss()} style={s.dismiss}><Text style={s.dismissText}>Tastatur schließen ⌄</Text></Pressable>
 {button(busy?'Abbrechen':'Bild erzeugen',busy?stop:generate,!busy&&(!prompt.trim()||!loaded||(mode==='offline'&&!currentInstalled)))}
 </View></KeyboardAvoidingView></SafeAreaView>;
}
const s=StyleSheet.create({footer:{paddingHorizontal:22,paddingBottom:6,borderTopWidth:1,borderColor:'#dce2d4',backgroundColor:'#f7f6f2'},dismiss:{minHeight:44,alignItems:'center',justifyContent:'center'},dismissText:{fontSize:14,fontWeight:'600',color:'#355c49'},page:{flex:1,backgroundColor:'#f7f6f2'},header:{padding:20,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},title:{fontFamily:Platform.OS==='ios'?'Georgia':'serif',fontSize:28,color:'#25322b'},body:{padding:22,paddingBottom:60},row:{flexDirection:'row',gap:12},label:{fontSize:10,letterSpacing:1.1,color:'#355c49',marginTop:22,marginBottom:8},note:{fontSize:12,lineHeight:19,color:'#798273',marginVertical:10},input:{backgroundColor:'#fffefa',borderWidth:1,borderColor:'#dce2d4',borderRadius:12,padding:14,fontSize:15,color:'#25322b'},button:{backgroundColor:'#355c49',padding:13,borderRadius:12,minHeight:44,marginVertical:8},buttonText:{color:'white',textAlign:'center',fontWeight:'600'},error:{color:'#9b3636',fontSize:13,lineHeight:20,marginVertical:12},image:{width:'100%',aspectRatio:1,borderRadius:16,marginTop:20}});
