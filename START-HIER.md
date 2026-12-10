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

## 3. TestFlight ohne manuelles P12 auf Windows

**Aktuelle Schritt-für-Schritt-Anleitung: [APPLE-SETUP.md](APPLE-SETUP.md).**

Der dauerhafte Signierschlüssel ist als GitHub-Secret IOS_SIGNING_KEY_PEM vorbereitet. Mit einem vom Nutzer selbst bei Apple erstellten Team-API-Key kann der neue Workflow das passende Zertifikat und Provisioning-Profil automatisch erstellen/abrufen. Noch fehlen ASC_KEY_ID, ASC_ISSUER_ID und ASC_KEY_P8 als GitHub-Secrets. Der erstmalige automatische Zertifikatsaufbau braucht entsprechende Admin-Rechte; Apple-Team-Keys sind nicht auf diese eine App beschränkbar. Kein Apple-Passwort/Key im Chat.

Die frühere Anleitung mit IOS_P12_BASE64 / IOS_P12_PASSWORD / IOS_PROFILE_BASE64 ist ersetzt. Kein Signing-Branch und kein zusätzlicher GitHub-PAT im Runner nötig. Secrets/Environment-Freigabe und Apple-Validierung sind vor Deployment zu beachten. Der neue macos-26-Lauf benötigt Xcode/SDK >=26; alter Kompilierungserfolg unter Xcode 16.4 allein genügt nicht für aktuelle App-Store-Connect-Uploads.

## 4. Echter Offline-Test

1. In MaJu zuerst Leicht herunterladen, App im Vordergrund lassen.
2. Nach Dateiprüfung Modell laden und kurze Frage stellen; Streaming/Stoppen prüfen.
3. App vollständig schließen, Flugmodus einschalten und WLAN aus.
4. Neu starten, Modell erneut laden und eine neue Frage beantworten lassen.
5. Erst danach Stark genauso testen. Dateigröße ist nicht Peak-RAM; iOS kann bei Speicherdruck beenden.
6. Für Arena-Power den eigenen API-Key direkt in MaJu eingeben, nicht als Build-Secret. Modellliste abrufen; API-Verbrauch/Guthaben beachten.

## 5. Ehrliche Grenzen

Noch kein bestätigter GitHub-macOS-Build, kein Signatur-/TestFlight-/iPhone-Inferenznachweis in der Erstellungsumgebung. Downloads ohne dauerhafte Wiederaufnahme; keine zusätzliche DB-Verschlüsselung, Face ID oder Exportfunktion. Bekannte Sicherheitsbefunde der Build-Werkzeugkette stehen in TESTSTATUS.md und AUDIT.json. Kein produktionsreifer öffentlicher Release.
