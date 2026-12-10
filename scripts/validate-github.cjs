const bundle=process.env.BUNDLE_ID||'';
if(!/^[A-Za-z][A-Za-z0-9-]*(\.[A-Za-z0-9-]+){2,}$/.test(bundle)||bundle==='com.example.maju')throw new Error('GitHub Actions Variable BUNDLE_ID fehlt oder enthält noch com.example.maju. Siehe START-HIER.md.');
if(process.env.TASK!=='native-check'){
 if(!/^[A-Z0-9]{10}$/.test(process.env.APPLE_TEAM_ID||''))throw new Error('GitHub Actions Variable APPLE_TEAM_ID fehlt/ist ungültig.');
 if(process.env.TASK==='testflight'&&!/^\d+$/.test(process.env.ASC_APP_ID||''))throw new Error('GitHub Actions Variable ASC_APP_ID fehlt/ist ungültig.');
}
console.log('GitHub-Projektvariablen geprüft.');
