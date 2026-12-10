# MaJu — öffentliches GitHub-Repository, privater iPhone-Chat

Dieser Stand ersetzt den früheren EAS-/Private-Repository-Weg. Repository: https://github.com/dejay58/KI-JuMa . Es bleibt auf ausdrücklichen Nutzerwunsch öffentlich.

## 1. Erster Build ohne private Schlüssel

1. Repository öffnen → **Settings → Secrets and variables → Actions → Variables**.
2. **New repository variable** → Name `BUNDLE_ID` → eigene eindeutige App-Kennung, z. B. nach dem Muster `com.deinname.maju`. `deinname` ersetzen. Nicht `com.example.maju` verwenden.
3. **Actions → MaJu — GitHub zu TestFlight → Run workflow**.
4. Standardbranch `main`, Aufgabe **native-check**, starten.
5. Auf die Ergebnisse von `verify` und `ios` warten. Der macOS-Runner kompiliert für ein echtes iOS-Geräteziel, aber ohne Signierung.

Dafür weder Node.js auf Windows installieren noch einen Apple- oder Arena-Key eingeben. Node, Ruby und Xcode laufen auf GitHub. Kein EAS-/Expo-Konto nötig; Expo ist hier nur SDK/Prebuild-Werkzeug. GitHub-Runner-Kontingent und mögliche Kosten vor Start prüfen.

**Grün bedeutet:** nativer Code ließ sich kompilieren. Noch keine installierbare App, keine TestFlight-Installation, kein Nachweis echter KI auf dem iPhone. Rot: die konkrete Fehlermeldung ohne Secrets prüfen/teilen.

## 2. Wichtige Änderung für Public

- Keine Signierungsdateien im Repository, auch nicht verschlüsselt in einem Branch.
- Kein `maju-signing`-Branch, kein fastlane-match-Git-Speicher mehr.
- Workflow benötigt nur `contents: read`, keinen persönlichen GitHub-Token.
- Kein automatischer Start bei Push oder Pull Request. Nur manuell vom Standardbranch.
- Keine IPA-/Signierungs-Archive als öffentlich abrufbare Workflow-Artifacts veröffentlichen.
- Private Projektnotizen, Tokens, P8/P12 und Profile niemals hochladen. `.gitignore` schützt nicht vor einem bewussten Browser-/API-Upload.

## 3. TestFlight nach erfolgreichem native-check

Signierung ist vorbereitet für ein bereits vorhandenes **Apple-Distribution-Zertifikat einschließlich privatem Schlüssel als P12** sowie ein passendes **App-Store-Provisioning-Profil**. Ein P8-API-Key allein genügt nicht.

**Diese Signaturdateien wurden noch nicht erstellt oder erhalten.** Falls du sie nicht hast, noch keinen TestFlight-Lauf starten: zuerst gemeinsam die sichere Erzeugung/Exportierung einrichten. Der aktuelle Workflow erstellt sie nicht automatisch. Ohne eigenen Mac benötigen wir dafür einen gesonderten kontrollierten Einrichtungsschritt; keine Zertifikate wahllos widerrufen oder Schlüssel öffentlich ablegen.

### Apple vorbereiten

1. Auf developer.apple.com/account eine explizite App-ID mit exakt deiner BUNDLE_ID registrieren.
2. MaJu beantragt Increased Memory Limit und Extended Virtual Addressing. Provisioning muss diese Entitlements erlauben. Bei Fehlern gezielt prüfen; Fähigkeiten garantieren keinen ausreichenden RAM.
3. In App Store Connect unter Apps → + die iOS-App mit derselben Bundle ID anlegen.
4. Deine Apple Team ID und numerische App-ID notieren.

### GitHub Variables

Unter Settings → Secrets and variables → Actions → Variables:

| Name | Wert |
|---|---|
| `BUNDLE_ID` | Eigene registrierte Bundle ID |
| `APPLE_TEAM_ID` | Zehnstellige Apple-Teamkennung |
| `ASC_APP_ID` | Numerische Apple-ID der App, nicht deine E-Mail |

### Geschütztes Environment und Secrets

Settings → Environments → **apple-signing** anlegen. Required reviewers und Beschränkung auf den Standardbranch aktivieren, soweit dein Tarif es unterstützt. Workflow- und Codeänderungen vor Secret-Freigabe prüfen. Nie fremden PR-Code mit Signing-Secrets ausführen.

Dort diese Secrets hinterlegen:

| Exakter Name | Inhalt |
|---|---|
| `ASC_KEY_ID` | App-Store-Connect-Key-ID |
| `ASC_ISSUER_ID` | Issuer ID |
| `ASC_KEY_P8` | Vollständiger mehrzeiliger P8-Text, inklusive PEM-Kopf/-Fuß, kein Base64 |
| `IOS_P12_BASE64` | Base64 des Distribution-P12 einschließlich privatem Schlüssel |
| `IOS_P12_PASSWORD` | Passwort dieses P12; für diesen Workflow nicht leer |
| `IOS_PROFILE_BASE64` | Base64 des passenden App-Store-Provisioning-Profils |

API-Team-Key in App Store Connect → Benutzer und Zugriff → Integrationen → App Store Connect API erstellen, für Upload geeignete Rolle (typischerweise App Manager). Team-Keys sind nicht auf diese einzelne App begrenzbar: entsprechend schützen. Privatdatei einmalig sicher herunterladen, nicht ins Repository legen.

Die beiden Base64-Werte sind **keine Verschlüsselung**. Nur als Secrets speichern. Bei bereits vorhandenen lokalen Dateien kann Windows PowerShell sie ohne Node.js in die Zwischenablage übernehmen:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Pfad\distribution.p12")) | Set-Clipboard
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Pfad\MaJu.mobileprovision")) | Set-Clipboard
```

Jeden Befehl einzeln ausführen und direkt das passende Secret speichern, bevor der nächste Befehl die Zwischenablage überschreibt. Dateien/Pfade müssen echt vorhanden sein. Keine Werte im Chat teilen.

### Upload starten

Actions → Run workflow → Aufgabe **testflight**. Der Job importiert P12/Profil nur vorübergehend auf dem gehosteten Runner, signiert und archiviert mit Xcode und lädt zu Apple hoch. Keine Repository-Schreibrechte nötig. Temporäre Signierungsdateien/Keychain werden soweit möglich entfernt; der gehostete Runner wird nach dem Job verworfen. Keine automatische öffentliche Veröffentlichung.

Anschließend App Store Connect → TestFlight → Verarbeitung/Compliance wahrheitsgemäß erledigen → interne Gruppe erstellen → dich hinzufügen → Build zuweisen → Einladung in TestFlight auf dem iPhone annehmen. Apple-Verarbeitung wird vom Upload-Job nicht vollständig abgewartet. TestFlight-Builds laufen nach 90 Tagen ab.

## 4. Echter Offline-Test

1. In MaJu zuerst Leicht herunterladen, App im Vordergrund lassen.
2. Nach Dateiprüfung Modell laden und kurze Frage stellen; Streaming/Stoppen prüfen.
3. App vollständig schließen, Flugmodus einschalten und WLAN aus.
4. Neu starten, Modell erneut laden und eine neue Frage beantworten lassen.
5. Erst danach Stark genauso testen. Dateigröße ist nicht Peak-RAM; iOS kann bei Speicherdruck beenden.
6. Für Arena-Power den eigenen API-Key direkt in MaJu eingeben, nicht als Build-Secret. Modellliste abrufen; API-Verbrauch/Guthaben beachten.

## 5. Ehrliche Grenzen

Noch kein bestätigter GitHub-macOS-Build, kein Signatur-/TestFlight-/iPhone-Inferenznachweis in der Erstellungsumgebung. Downloads ohne dauerhafte Wiederaufnahme; keine zusätzliche DB-Verschlüsselung, Face ID oder Exportfunktion. Bekannte Sicherheitsbefunde der Build-Werkzeugkette stehen in TESTSTATUS.md und AUDIT.json. Kein produktionsreifer öffentlicher Release.
