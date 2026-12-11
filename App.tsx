import ImageStudio from './src/ImageStudio';
import React,{useEffect,useRef,useState} from 'react';
import {Alert,AppState,KeyboardAvoidingView,Linking,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,ActivityIndicator} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import {MODELS,sizeGB,type Model} from './src/models';
import {available,cancelDownload,download,remove} from './src/download';
import {prepareStorage,readChats,writeChats} from './src/storage';
import {loadLocal,releaseLocal,answerLocal,stopLocal} from './src/local';
import {answerCloud,getModels,readKey,saveKey,stopCloud} from './src/cloud';
import {type Chat,type Mode,type Message,makeChat,uid} from './src/types';

const C={bg:'#f7f6f2',ink:'#25322b',green:'#355c49',muted:'#798273',line:'#dce2d4',pale:'#e8eddf',white:'#fffefa'};
function Button({title,onPress,secondary=false,disabled=false}:{title:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[s.button,secondary&&s.secondary,disabled&&{opacity:.4}]}><Text style={[s.buttonText,secondary&&{color:C.green}]}>{title}</Text></Pressable>
}
function MaJu(){
 const [images,setImages]=useState(false);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[mode,setMode]=useState<Mode>('private');
 const [chats,setChats]=useState<Chat[]>([]),[chatId,setChatId]=useState(''),[draft,setDraft]=useState('');
 const [model,setModel]=useState<Model>(MODELS[0]),[installed,setInstalled]=useState<string[]>([]),[loaded,setLoaded]=useState('');
 const [sheet,setSheet]=useState<'models'|'settings'|'history'|null>(null),[progress,setProgress]=useState(0),[downloading,setDownloading]=useState('');
 const [key,setKey]=useState(''),[cloudModel,setCloudModel]=useState(''),[cloudModels,setCloudModels]=useState<string[]>([]),[loadingModels,setLoadingModels]=useState(false);
 const chatsRef=useRef<Chat[]>([]),lock=useRef(false),scroll=useRef<ScrollView>(null),appActive=useRef(true),stopRequested=useRef(false),bootOk=useRef(false);
 const current=chats.find(c=>c.id===chatId);
 const commit=(next:Chat[])=>{chatsRef.current=next;setChats(next)};
 const fail=(e:unknown)=>Alert.alert('MaJu',e instanceof Error?e.message:String(e));
 const persist=async()=>{if(bootOk.current)await writeChats(chatsRef.current)};
 const refresh=async()=>{const ids:string[]=[];for(const m of MODELS)if(await available(m))ids.push(m.id);setInstalled(ids)};
 useEffect(()=>{
  let mounted=true;
  (async()=>{
   await prepareStorage();const saved=await readChats();const k=await readKey();const cm=await SecureStore.getItemAsync('maju.arena.model');
   if(!mounted)return;
   const first=saved.find(c=>c.mode==='private')||makeChat('private');
   const all=saved.some(c=>c.id===first.id)?saved:[first,...saved];
   commit(all);setChatId(first.id);setKey(k);setCloudModel(cm||'');await refresh();bootOk.current=true;setReady(true);
  })().catch(e=>{if(mounted){setNotice('Start fehlgeschlagen. App schließen und erneut öffnen; vorhandene Chats werden nicht überschrieben.');fail(e)}});
  const sub=AppState.addEventListener('change',state=>{
   appActive.current=state==='active';
   if(state!=='active'){
    stopRequested.current=true;cancelDownload();stopCloud();void stopLocal()?.catch(()=>{});
    void persist().catch(()=>{});
   }
  });
  return()=>{mounted=false;sub.remove();cancelDownload();stopCloud();void stopLocal()?.catch(()=>{})};
 },[]);
 const newChat=(nextMode:Mode=mode)=>{const c=makeChat(nextMode);commit([c,...chatsRef.current]);setChatId(c.id);setDraft('');void persist().catch(fail);setSheet(null)};
 const switchMode=async(next:Mode)=>{
  if(lock.current||next===mode)return;
  const apply=async()=>{
   lock.current=true;setBusy('Modus wechseln …');
   try{
    await releaseLocal();setLoaded('');setMode(next);setDraft('');setNotice('');
    const c=chatsRef.current.find(c=>c.mode===next);
    if(c)setChatId(c.id);else newChat(next);
    if(next==='cloud'&&(!key||!cloudModel))setSheet('settings');
   }catch(e){fail(e)}finally{lock.current=false;setBusy('')}
  };
  if(next==='cloud')Alert.alert('Arena aktivieren?','Neue Nachrichten und der Verlauf dieses separaten Power-Chats werden an Arena gesendet. Private Chats bleiben auf dem Gerät. API-Nutzung kann Kosten verursachen.',[{text:'Privat bleiben',style:'cancel'},{text:'Power aktivieren',onPress:()=>void apply()}]);
  else await apply();
 };
 const load=async(m:Model)=>{
  if(lock.current)return;lock.current=true;setBusy(`${m.name} prüfen und laden …`);setLoaded('');setNotice('');
  try{const info=await loadLocal(m);setModel(m);setLoaded(m.id);setNotice(info.gpu?'Modell bereit · Metal aktiv':'Modell bereit · ohne GPU-Beschleunigung');setSheet(null)}catch(e){fail(e)}finally{lock.current=false;setBusy('')}
 };
 const startDownload=(m:Model)=>{
  if(lock.current)return;
  Alert.alert('Modell herunterladen',`${m.name} · ${sizeGB(m.bytes)}\n\nBitte WLAN verwenden. Der Download braucht Internet und kann Mobilfunkvolumen verbrauchen. App im Vordergrund lassen. Abgebrochene Downloads starten in diesem Testbuild neu.\n\nLizenz: ${m.license}`, [{text:'Abbrechen',style:'cancel'},{text:'Herunterladen',onPress:()=>void (async()=>{
   if(lock.current)return;lock.current=true;setDownloading(m.id);setBusy('Download läuft …');setProgress(0);
   try{await releaseLocal();setLoaded('');await download(m,setProgress,()=>setBusy('SHA-256 wird geprüft …'));await refresh();setNotice('Download geprüft. Du kannst das Modell jetzt laden.')}catch(e){fail(e)}finally{setDownloading('');setBusy('');lock.current=false}
  })()}]);
 };
 const deleteModel=(m:Model)=>Alert.alert('Modell löschen?',`${sizeGB(m.bytes)} werden freigegeben.`,[{text:'Behalten',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>void (async()=>{
  if(lock.current)return;lock.current=true;setBusy('Modell löschen …');
  try{await releaseLocal();setLoaded('');await remove(m);await refresh()}catch(e){fail(e)}finally{lock.current=false;setBusy('')}
 })()}]);
 const send=async()=>{
  if(lock.current||!current||!draft.trim()||!ready)return;
  if(mode==='private'&&loaded!==model.id){setSheet('models');return}
  if(mode==='cloud'&&(!key||!cloudModel)){setSheet('settings');return}
  const content=draft.trim();if(content.length>24000){fail(new Error('Bitte kürze die Nachricht auf höchstens 24.000 Zeichen.'));return}
  lock.current=true;stopRequested.current=false;setBusy('Antwort entsteht …');setNotice('');setDraft('');
  const id=current.id,assistantId=uid();
  const messages:Message[]=[...current.messages,{id:uid(),role:'user',content}];
  const update=(answer:string)=>{
   commit(chatsRef.current.map(c=>c.id===id?{...c,title:c.messages.length?c.title:content.slice(0,48),updated:Date.now(),messages:[...messages,{id:assistantId,role:'assistant',content:answer}]}:c));
  };
  update('');
  try{
   await persist();
   if(!appActive.current||stopRequested.current)return;
   if(mode==='private')await answerLocal(messages,update,()=>setNotice('Kontext 2048: ältere Gesprächsrunden wurden für diese Antwort ausgelassen. Der gespeicherte Chat bleibt vollständig.'));
   else await answerCloud(key,cloudModel,messages,update);
   const answer=chatsRef.current.find(c=>c.id===id)?.messages.find(m=>m.id===assistantId)?.content;
   if(!answer&&!stopRequested.current)throw new Error('Keine Antwort erhalten. Prüfe Runtime/Modell oder Cloud-Konfiguration.');
  }catch(e){fail(e)}finally{
   // Empty failed/interrupted replies are not sent back as assistant turns.
   commit(chatsRef.current.map(c=>c.id===id?{...c,messages:c.messages.filter(m=>m.id!==assistantId||m.content.length>0)}:c));
   try{await persist()}catch(e){fail(e)}lock.current=false;setBusy('');
  }
 };
 const stop=()=>{stopRequested.current=true;stopCloud();void stopLocal()?.catch(fail)};
 const saveSettings=async()=>{
  try{await saveKey(key);await SecureStore.setItemAsync('maju.arena.model',cloudModel.trim());setCloudModel(cloudModel.trim());setNotice('Arena-Einstellungen auf diesem Gerät gespeichert.');setSheet(null)}catch(e){fail(e)}
 };
 const fetchModels=async()=>{
  if(loadingModels)return;setLoadingModels(true);
  try{await saveKey(key);const list=await getModels(key.trim());setCloudModels(list);if(!list.length)throw new Error('Für diesen Schlüssel sind keine Modelle verfügbar.')}catch(e){fail(e)}finally{setLoadingModels(false)}
 };
 const deleteChat=(id:string)=>Alert.alert('Gespräch löschen?','Der lokale Verlauf wird entfernt. Bereits an Arena gesendete Daten werden dadurch nicht beim Anbieter gelöscht.',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:()=>{
  if(lock.current)return;
  const rest=chatsRef.current.filter(c=>c.id!==id);const selected=rest.find(c=>c.mode===mode)||makeChat(mode);
  const next=rest.some(c=>c.id===selected.id)?rest:[selected,...rest];commit(next);if(id===chatId)setChatId(selected.id);void persist().catch(fail);
 }}]);
 return <SafeAreaView style={s.safe}><StatusBar style="dark"/><KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
  <View style={s.top}><Pressable accessibilityRole="button" accessibilityLabel="Gespräche öffnen" disabled={!!busy||!ready} onPress={()=>setSheet('history')} style={s.icon}><Text style={s.iconText}>☰</Text></Pressable><Text style={s.brand}>MaJu</Text><Pressable accessibilityRole="button" accessibilityLabel="Neues Gespräch" disabled={!!busy||!ready} onPress={()=>newChat()} style={s.icon}><Text style={s.iconText}>＋</Text></Pressable></View>
  <View style={s.modes}>{(['private','cloud'] as const).map(m=><Pressable key={m} accessibilityRole="tab" accessibilityState={{selected:mode===m}} disabled={!!busy||!ready} onPress={()=>void switchMode(m)} style={[s.mode,mode===m&&s.modeActive]}><Text style={{color:mode===m?C.green:C.muted,fontWeight:mode===m?'600':'400'}}>{m==='private'?'◉  Privat':'☁  Power'}</Text></Pressable>)}</View>
  <Pressable accessibilityRole="button" disabled={!!busy||!ready} onPress={()=>void (async()=>{if(lock.current)return;lock.current=true;setBusy('Bildmodus öffnen …');try{await releaseLocal();setLoaded('');setImages(true)}catch(e){lock.current=false;fail(e)}finally{setBusy('')}})()}><Text style={[s.modelText,{textAlign:'center',padding:12}]}>Bilder · Offline / Cloud ↗</Text></Pressable>
  <Text style={s.status}>{mode==='private'?(loaded?'●  Lokale Engine bereit · kein Cloud-Fallback':'○  Privat · Modell noch nicht geladen'):'☁  Arena · Nachrichten verlassen dein iPhone'}</Text>
  <ScrollView ref={scroll} style={s.flex} contentContainerStyle={s.conversation} keyboardShouldPersistTaps="handled" onContentSizeChange={()=>scroll.current?.scrollToEnd({animated:true})}>
   {!current?.messages.length?<View style={s.empty}><Text style={s.kicker}>{mode==='private'?'DEIN PRIVATER RAUM':'BEWUSST VERBUNDEN'}</Text><Text style={s.greeting}>Was beschäftigt{ '\n'}dich gerade?</Text><Text style={s.description}>{mode==='private'?'Ein Gespräch, das auf deinem iPhone bleibt. Lade zuerst eines deiner Modelle.':'Ein eigener Chat mit Arena. Dein privater Verlauf wird nicht übernommen.'}</Text>{mode==='private'&&<Button title="Modell auswählen" onPress={()=>setSheet('models')} disabled={!!busy||!ready}/>}</View>:current.messages.map(m=><View key={m.id} style={m.role==='user'?s.user:s.assistant}>{m.role==='assistant'&&<Text style={s.kicker}>MAJU · {mode==='private'?'LOKAL':'ARENA'}</Text>}<Text selectable style={s.message}>{m.content||'…'}</Text></View>)}
   {!!notice&&<Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
  </ScrollView>
  {!!busy&&<View style={s.busy}><ActivityIndicator size="small" color={C.green}/><Text style={s.busyText}>{busy}</Text></View>}
  <View style={s.bottom}>
   <Pressable disabled={!!busy||!ready} accessibilityRole="button" onPress={()=>setSheet(mode==='private'?'models':'settings')} style={s.modelPicker}><Text style={s.modelText}>{mode==='private'?`${model.name} · ${model.label}  ⌄`:(cloudModel||'Arena einrichten')+'  ⌄'}</Text></Pressable>
   <View style={s.composer}><TextInput accessibilityLabel="Nachricht" editable={ready&&!busy} value={draft} onChangeText={setDraft} placeholder="Was beschäftigt dich?" placeholderTextColor="#929b8b" multiline maxLength={24000} style={s.input}/><Pressable accessibilityRole="button" accessibilityLabel={busy?'Antwort stoppen':'Nachricht senden'} onPress={busy?stop:()=>void send()} disabled={!ready||(!!busy&&busy!=='Antwort entsteht …')||(!busy&&!draft.trim())} style={[s.send,(!ready||(!busy&&!draft.trim()))&&{opacity:.4}]}><Text style={s.sendText}>{busy?'■':'↑'}</Text></Pressable></View>
   <Text style={s.footnote}>Früher Testbuild · KI kann sich irren · keine Hintergrund-Inferenz</Text>
  </View>
 </KeyboardAvoidingView>
 <Modal visible={images} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{}}>{images&&<ImageStudio onClose={()=>{setImages(false);lock.current=false;setNotice('Bildengine freigegeben. Für lokalen Chat das Textmodell erneut laden.')}}/>}</Modal>
 <Modal visible={sheet!==null} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setSheet(null)}><SafeAreaView style={s.safe}><View style={s.sheetHeader}><Text style={s.sheetTitle}>{sheet==='models'?'Deine Modelle.':sheet==='settings'?'Arena verbinden.':'Deine Gespräche.'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Schließen" onPress={()=>setSheet(null)} style={s.icon}><Text style={s.iconText}>×</Text></Pressable></View><ScrollView contentContainerStyle={s.sheetBody} keyboardShouldPersistTaps="handled">
 {sheet==='models'&&<><Text style={s.description}>Einmal herunterladen, danach offline nutzen. Immer nur ein Modell im Arbeitsspeicher. Huihui Qwen3.5 4B Abliterated in i1-Q5_K_M ist die neue Qualitätsoption fürs iPhone 16 Pro. Etwa 3,11 GB Download. Abliteration soll Ablehnungen reduzieren, garantiert aber keine Filterfreiheit oder bessere Antworten. Speicherverhalten und Qualität sind auf deinem Gerät noch zu prüfen. Frühere Chatmodelle werden beim Start dieses Updates entfernt; Chats bleiben erhalten.</Text>{MODELS.map(m=><View key={m.id} style={[s.card,loaded===m.id&&s.selected]}><Text style={s.kicker}>{'QUALITÄT · IPHONE 16 PRO · GERÄTETEST OFFEN'}</Text><Text style={s.cardTitle}>{m.label}</Text><Text style={s.description}>{m.name} · {m.quant}{'\n'}{sizeGB(m.bytes)} · {m.license}</Text>{downloading===m.id?<><View accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:Math.round(progress*100)}} style={s.track}><View style={[s.fill,{width:`${progress*100}%`}]}/></View><Text style={s.description}>{busy} · {Math.round(progress*100)} %</Text><Button title="Download abbrechen" onPress={cancelDownload} secondary/></>:installed.includes(m.id)?<><Button title={loaded===m.id?'Geladen':`Prüfen und laden · ${m.label}`} onPress={()=>void load(m)} disabled={!!busy||mode!=='private'||loaded===m.id}/><Button title="Vom Gerät löschen" onPress={()=>deleteModel(m)} secondary disabled={!!busy}/></>:<Button title={`Herunterladen · ${sizeGB(m.bytes)}`} onPress={()=>startDownload(m)} disabled={!!busy}/>}
 <Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(`https://huggingface.co/${m.repo}`)}><Text style={s.link}>Modellkarte & Lizenz ↗</Text></Pressable></View>)}<Text style={s.fine}>App beim Download geöffnet lassen. Bei Abbruch oder Hintergrundwechsel wird die Teildatei verworfen. Beim Laden wird SHA-256 erneut geprüft; das kann etwas dauern. iOS kann die App bei Speichermangel beenden.</Text></>}
 {sheet==='settings'&&<><Text style={s.description}>Arena-Power-Modus verwendet die offizielle API. Nur Inhalte des Power-Chats werden übertragen. Es gelten die Regeln des Anbieters; API-Nutzung kann Kosten verursachen.</Text><Text style={s.fieldLabel}>DEIN ARENA-API-SCHLÜSSEL</Text><TextInput style={s.field} value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Schlüssel hier eingeben" accessibilityLabel="Arena API Schlüssel"/><Text style={s.fine}>Speicherung in der iOS Keychain, nur auf diesem Gerät. Nicht in GitHub oder im Chat teilen.</Text><Button title={loadingModels?'Modelle werden abgefragt …':'Verfügbare Arena-Modelle abrufen'} onPress={()=>void fetchModels()} secondary disabled={loadingModels||!key.trim()}/><Text style={s.fieldLabel}>MODELL-ID</Text><TextInput accessibilityLabel="Arena Modell-ID" style={s.field} value={cloudModel} onChangeText={setCloudModel} autoCapitalize="none" autoCorrect={false} placeholder="Aus deinem Arena-Konto"/>{cloudModels.map(id=><Pressable key={id} accessibilityRole="button" onPress={()=>setCloudModel(id)} style={s.listItem}><Text style={s.listText}>{id===cloudModel?'●  ':''}{id}</Text></Pressable>)}<Text style={s.fine}>Für allgemeinen Chat ein passendes direktes Modell wählen. Der Coding-Router ist nicht ungeprüft als Alltagschat vorgesehen. HTTP-Endpunkt ist fest auf https://api.arena.ai/v1 begrenzt.</Text><Button title="Auf diesem Gerät speichern" onPress={()=>void saveSettings()} disabled={loadingModels}/><Button title="Gespeicherten API-Schlüssel entfernen" onPress={()=>void (async()=>{try{await saveKey('');setKey('');setCloudModels([]);setNotice('API-Schlüssel entfernt.')}catch(e){fail(e)}})()} secondary/><Pressable accessibilityRole="link" onPress={()=>void Linking.openURL('https://platform.arena.ai/dashboard/keys')}><Text style={s.link}>Arena-Schlüssel im Browser erstellen ↗</Text></Pressable><Text style={s.fine}>Chats liegen lokal mit iOS-Dateischutz und ohne iCloud-Backup im App-Speicher. Dieser Testbuild hat noch keine zusätzliche Datenbankverschlüsselung oder Face-ID-Sperre.</Text></>}
 {sheet==='history'&&<><Text style={s.description}>Privat und Power sind getrennte Gesprächsbereiche. Auch Power-Verläufe werden lokal gespeichert. Keine automatische Synchronisierung.</Text>{chats.filter(c=>c.mode===mode).map(c=><View key={c.id} style={s.card}><Pressable accessibilityRole="button" onPress={()=>{setChatId(c.id);setDraft('');setSheet(null)}}><Text style={s.cardTitle}>{c.title}</Text><Text style={s.fine}>{c.mode==='private'?'Privat':'Arena'} · {new Date(c.updated).toLocaleDateString('de-AT')}</Text></Pressable><Button title="Gespräch löschen" onPress={()=>deleteChat(c.id)} secondary/></View>)}<Button title="Neues Gespräch" onPress={()=>newChat()}/></>}
 {!!busy&&<Text style={s.notice}>{busy}</Text>}
 </ScrollView></SafeAreaView></Modal></SafeAreaView>
}
export default function App(){return <SafeAreaProvider><MaJu/></SafeAreaProvider>}
const s=StyleSheet.create({
 flex:{flex:1},safe:{flex:1,backgroundColor:C.bg},top:{paddingHorizontal:16,paddingVertical:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},brand:{fontFamily:Platform.OS==='ios'?'Georgia':'serif',fontSize:32,letterSpacing:-1,color:C.ink},icon:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},iconText:{fontSize:26,color:C.ink},modes:{marginHorizontal:23,padding:4,backgroundColor:C.pale,borderRadius:15,flexDirection:'row'},mode:{flex:1,alignItems:'center',justifyContent:'center',minHeight:44,borderRadius:11},modeActive:{backgroundColor:C.bg},status:{textAlign:'center',color:C.muted,fontSize:11,marginVertical:12,paddingHorizontal:16},conversation:{paddingHorizontal:24,paddingBottom:18},empty:{paddingTop:55,paddingBottom:40},kicker:{fontSize:10,letterSpacing:1.6,color:C.green,fontWeight:'600',marginBottom:12},greeting:{fontFamily:Platform.OS==='ios'?'Georgia':'serif',fontSize:38,lineHeight:45,color:C.ink,marginBottom:17,letterSpacing:-1},description:{fontSize:14,lineHeight:22,color:C.muted},user:{backgroundColor:C.pale,marginLeft:30,borderRadius:19,borderBottomRightRadius:5,padding:16,marginVertical:12},assistant:{paddingVertical:15},message:{fontSize:16,lineHeight:25,color:C.ink},notice:{fontSize:12,lineHeight:19,color:C.green,paddingVertical:16},bottom:{paddingHorizontal:18,paddingBottom:6},modelPicker:{minHeight:44,alignItems:'center',justifyContent:'center'},modelText:{fontSize:12,color:C.muted},composer:{borderWidth:1,borderColor:C.line,backgroundColor:C.white,borderRadius:25,padding:6,paddingLeft:16,flexDirection:'row',alignItems:'flex-end'},input:{flex:1,fontSize:15,minHeight:42,maxHeight:120,paddingTop:11,paddingBottom:9,color:C.ink},send:{width:44,height:44,borderRadius:22,backgroundColor:C.green,alignItems:'center',justifyContent:'center'},sendText:{color:'white',fontSize:24},footnote:{textAlign:'center',fontSize:9,color:C.muted,marginTop:9,marginBottom:5},busy:{flexDirection:'row',justifyContent:'center',alignItems:'center',padding:9,gap:8},busyText:{fontSize:11,color:C.green,flexShrink:1},button:{backgroundColor:C.green,borderRadius:13,minHeight:46,padding:13,alignItems:'center',justifyContent:'center',marginTop:12},buttonText:{fontSize:14,color:'white',fontWeight:'600'},secondary:{backgroundColor:'transparent',borderWidth:1,borderColor:C.line},sheetHeader:{paddingHorizontal:22,paddingTop:12,paddingBottom:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sheetTitle:{fontFamily:Platform.OS==='ios'?'Georgia':'serif',fontSize:27,color:C.ink,flexShrink:1},sheetBody:{padding:23,paddingTop:5,paddingBottom:50},card:{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,padding:18,marginTop:17},selected:{borderColor:'#77936a',backgroundColor:'#eff2e8'},cardTitle:{fontSize:20,color:C.ink,marginBottom:8,fontWeight:'500'},fine:{fontSize:11,lineHeight:18,color:C.muted,marginTop:12},track:{height:5,backgroundColor:C.pale,borderRadius:4,overflow:'hidden',marginTop:16},fill:{height:5,backgroundColor:C.green},link:{color:C.green,fontSize:12,paddingTop:17,paddingBottom:8,textDecorationLine:'underline'},fieldLabel:{fontSize:10,letterSpacing:1.3,color:C.green,marginTop:25,marginBottom:9},field:{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,minHeight:48,backgroundColor:C.white,fontSize:14,color:C.ink},listItem:{paddingVertical:14,borderBottomWidth:1,borderColor:C.line},listText:{fontSize:13,color:C.green}
});
