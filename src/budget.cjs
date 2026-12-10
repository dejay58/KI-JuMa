async function fitHistory(history,countTokens,budget,shouldStop=()=>false){
 let kept=history.slice(),trimmed=false;
 while(true){
  if(shouldStop())throw new Error('Generierung abgebrochen.');
  if(await countTokens(kept)<=budget)return {history:kept,trimmed};
  const next=kept.findIndex((m,i)=>i>0 && m.role==='user');
  if(next<0)throw new Error('Diese Nachricht ist für Kontext 2048 zu lang. Bitte kürzen.');
  kept=kept.slice(next);trimmed=true;
 }
}
module.exports={fitHistory};
