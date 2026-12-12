# MaJu 0.1.0 — Prüfstatus

## Bestanden in dieser Erstellungsumgebung (Linux)

- `npm run typecheck`: TypeScript ohne Fehler.
- `npm test`: 8 Tests bestanden. Abgedeckt sind Kontextkürzung, Überlänge, Abbruch vor Generierung sowie SSE-Frames über Chunkgrenzen, CRLF und Abschluss ohne Leerzeile.
- `expo-doctor`: 18 von 18 Prüfungen bestanden.
- `expo prebuild --platform ios --no-install`: natives Xcode-Projekt mit Plugins, iOS-16-Mindestziel, New Architecture und beiden Memory-Entitlements erzeugt.
- `expo export --platform ios`: iOS-Hermes-JavaScript-Bundle erfolgreich erstellt.
- Gewünschte Modellartefakte anhand Hugging-Face-API-Metadaten festgehalten: Dateiname, Repository-Revision, Bytes und SHA-256. **Kein mehrgigabytegroßer Modell-Download hier ausgeführt.**
- Im vendorten llama.cpp-Quellstand sind `qwen35` und `lfm3` als Architekturen vorhanden. Das ist kein Beweis für fehlerfreie Inferenz der konkreten Quants auf iOS.
- Die beiden nativen Download-Artefakt-URLs der gepinnten llama.rn-Version antworten auf HEAD mit HTTP 200. Die Binärartefakte selbst wurden hier nicht installiert/kompiliert.

## Nicht ausgeführt / nicht bewiesen

- CocoaPods-Installation oder Xcode-Kompilierung auf macOS.
- Apple-Signierung, GitHub-macOS-Build, Upload, TestFlight-Installation.
- Modellinitialisierung und Token-Streaming auf einem physischen iPhone 14.
- Peak-RAM, Tokenrate, Wärmeentwicklung, Langzeitstabilität, Background-/Jetsam-Verhalten.
- Authentifizierter Arena-API-Aufruf und Streaming im iOS-Netzwerkstack. Es wurde kein API-Key angefordert oder verwendet.
- Netzwerk-/Datenschutz-Audit auf dem Gerät.
- Native Dateischutz-/Backup-Eigenschaften auf physischem Gerät überprüft.
- Barrierefreiheitsabnahme mit VoiceOver/Dynamic Type auf echtem Gerät.

**Diese offenen Punkte sind der Zweck des ersten nativen Testbuilds, kein behaupteter Erfolg.**

## Abhängigkeiten und Sicherheit

`AUDIT.json` enthält den vollständigen letzten maschinellen Bericht von `npm audit --omit=dev`. Stand dieser Lieferung: **32 Meldungen: 30 moderat, 2 hoch**, darunter `tar` und eine weitergereichte Meldung in `@expo/cli`. Dass npm sie auch bei `--omit=dev` listet, ist wichtig; die Build-Werkzeuge werden hier durch Expo als normale Abhängigkeiten eingebunden. Daraus folgt weder, dass alle Befunde die iOS-Laufzeit betreffen, noch dass sie ignoriert werden dürfen.

Sicherheitskorrekturen für `postcss` und `image-size` sind fest überschrieben. Eine erzwungene Aktualisierung auf tar 8 wurde tatsächlich ausprobiert und wegen einer inkompatiblen Streaming-API in Expo Prebuild wieder verworfen. Mit tar 7.5.24 funktionieren Prebuild und JS-Bündelung, es bleiben jedoch Audit-Meldungen offen. React Native wird einheitlich auf 0.81.5 gehalten, damit keine zweite inkompatible native RN-Kopie eingeschleust wird.

Vor Produktionsnutzung/öffentlicher Verteilung ist die Expo-/React-Native-Werkzeugkette auf eine kompatible, gepatchte Kombination zu aktualisieren und vollständig erneut nativ zu testen. Bis dahin nur eigener kontrollierter Machbarkeitstest; keine fremden Templates, Archive oder Pull-Request-Workflows mit Signier-/Expo-Zugangsdaten ausführen. Nicht blind `npm audit fix --force` benutzen. Ein grüner Expo-Doctor ersetzt keine Sicherheitsprüfung.

Die llama.rn-Version `0.13.0-rc.13` ist eine **Vorabversion**. Sie wurde bewusst gepinnt, weil der enthaltene Quellstand beide gewünschten Architekturen kennt; die native Eignung bleibt zu verifizieren.

## Bewusster Umfang dieses Teststandes

- Downloads: Vordergrund, keine dauerhafte Wiederaufnahme, kein WLAN-Zwang; ausdrücklicher Datenverbrauchshinweis vor Start.
- Kein automatischer Cloud-Fallback.
- Lokale Chats mit iOS-Dateischutz; keine zusätzliche Datenbankverschlüsselung, Face ID oder Exportfunktion.
- „Unzensiert“ ist keine Garantie für jede Antwort und keine Zusage für Cloud-Modelle.
- Keine öffentliche App-Store-/Lizenz-/Compliance-Freigabe.


## Umstellung auf GitHub-only

Der bisherige EAS-Workflow und seine Konfigurationsdateien wurden entfernt. Der neue Workflow nutzt GitHubs macOS-Runner und fastlane. Ein Lauf kann ohne Apple-Secrets zuerst nur nativ kompilieren; Signing-Setup und TestFlight sind getrennte manuell wählbare Aufgaben. Native Checks sind **noch nicht auf GitHub ausgeführt**.

Fastfile-Ruby-Syntax und YAML-Struktur wurden lokal geprüft; Node-Codeprüfungen und JS-Bündelung laufen weiterhin durch. Das macOS-Xcode-Projekt wird mit eigener Bundle ID aus GitHub-Variablen generiert. Gemfile.lock fixiert fastlane/CocoaPods samt Abhängigkeiten. Das ist kein Ersatz für den ersten echten GitHub-Lauf.

Apple-Team-API-Schlüssel für das Signing-Bootstrap sind weitreichend. Es wird kein persönlicher GitHub-Token angefordert, sondern der kurzlebige Workflow-Token für einen verschlüsselten Signing-Branch im selben privaten Repository verwendet. Signierungsdateien nicht unverschlüsselt hochladen; Secrets nicht in Logs, Chat oder Issues teilen. GitHub- und Apple-Berechtigungen, Zertifikatslimits und Entitlements können den ersten Lauf blockieren und müssen anhand konkreter Fehler geprüft werden.

Zusätzlich wurde der neue GitHub-Actions-Workflow mit **actionlint 1.7.7** ohne Befund geprüft (ShellCheck/Pyflakes dabei deaktiviert). Die Ruby-Syntaxprüfung für fastlane ist erfolgreich. Acht bestehende Unit-Tests und TypeScript laufen nach der Umstellung unverändert durch. Expo Prebuild mit einer Test-Bundle-ID wurde erneut erfolgreich ausgeführt. Kein authentifizierter Apple-Aufruf wurde gemacht.

## Aktueller Public-Repository-Weg (ersetzt frühere Signing-Branch-Anleitung)

Auf ausdrücklichen Nutzerwunsch bleibt das Zielrepository öffentlich. Der bisherige match-/Signing-Branch-Ansatz wurde entfernt. Aktueller Workflow: native-check ohne Secrets; testflight mit vorhandenem P12, dessen Passwort und App-Store-Profil aus geschützten GitHub-Secrets. Nur lesende Repository-Berechtigung; kein Upload von IPA-/Signing-Artifacts. Die Signaturmaterialien sind noch nicht eingerichtet. Kein automatischer Signing-Bootstrap im öffentlichen Repository.

Nach dieser Anpassung: Ruby-Syntax und actionlint ohne Befund geprüft. Keine nativen macOS-/Apple-Tests dadurch ersetzt. Historische Notizen über match/setup-signing oben beschreiben ausschließlich den verworfenen privaten Ansatz.


## Erster tatsächlicher GitHub-Lauf und Korrektur

Run #1: https://github.com/dejay58/KI-JuMa/actions/runs/48486881217 . verify erfolgreich; auf macos-15 (Xcode 16.4) liefen Ruby-Setup, npm-Installation und Expo Prebuild durch. CocoaPods stoppte bei React-Native-Codegen: `Unrecognized generic type 'ArrayBuffer' in NativeModule spec` in ReactNativeFsSpec. Xcode-Kompilierung wurde noch nicht erreicht.

Ursache: @dr.pogodin/react-native-fs 2.41.0 verwendet ArrayBuffer im nativen Spec, nicht kompatibel mit dem hier gepinnten RN-0.81-Codegen. Gezielter Pin auf **2.40.0**: noch ohne diese Spec-Änderung, aber bereits mit nativem blockweisen Hashing großer Dateien. TypeScript und acht Unit-Tests nach Änderung bestanden; der vollständige iOS-Codegen läuft lokal jetzt erfolgreich für llama.rn, safe-area-context und ReactNativeFsSpec durch. Zusätzlicher Codegen-Check in Linux-verify, damit diese Fehlerklasse vor dem macOS-Job sichtbar wird. Neuer nativer Build muss den weiteren Verlauf erst bestätigen.


## Native Kompilierung erfolgreich; automatische Signierung vorbereitet

Run #2: https://github.com/dejay58/KI-JuMa/actions/runs/48488981249 — verify und ios erfolgreich, einschließlich CocoaPods und Xcode-Kompilierung für generic iOS device ohne Signierung. Das ist der erste native Kompilierungsnachweis, aber kein Inferenznachweis.

Für aktuelle Apple-Uploads wurde macos-26 mit expliziter Xcode-/SDK-26-Prüfung vorbereitet (Apple-Anforderung seit 28. April 2026). Dieser Toolchain-Wechsel muss erneut gebaut werden. Neues Signing-Verfahren: dauerhafter RSA-Schlüssel als IOS_SIGNING_KEY_PEM, vorhandenes passendes Distribution-Zertifikat wiederfinden, nur bei Bedarf neu erstellen, Profil über Apple abrufen/erstellen, temporäres P12 auf Runner. Kein GitHub-Schreibtoken im Workflow, kein Signing-Branch, keine Signierungs-Artifacts. Apple-Team-API-Key noch nicht vorhanden. Environment-Konfiguration per Projekt-Token HTTP403; keine erfolgreichen Schutzregeln behaupten.

Lokale Ruby-Hilfstests prüfen Schlüssel-Roundtrip, CSR-Signatur, passenden/falschen Schlüssel und Ablaufdatum. Ruby-Syntax und actionlint 1.7.12 erfolgreich. Apple-Rollen, Zertifikatsanlage, Profil-/Entitlement-Kompatibilität und Upload sind noch ungetestet. Die vorherige manuelle P12-Anleitung ist historisch; APPLE-SETUP.md beschreibt den aktuellen Weg.


## Bestehendes Zertifikat wiederverwenden statt Zertifikatskontingent belasten

Erster TestFlight-Lauf 48499652520 stoppte bei Apple HTTP409: bereits vorhandenes Distribution-Zertifikat oder offene Anfrage. Kein signiertes Archiv/Upload. Lesende Prüfung zeigte mehrere vorhandene Zertifikate, keines passend zum zunächst generierten neuen Schlüssel.

Nach expliziter Nutzerfreigabe wurde über einen temporären GitHub-Workflow ein vorhandenes Distribution-P12 mit Passwort direkt aus einem anderen eigenen Projekt nach MaJu-Secrets übertragen. P12/Passwort, Key-Match und Ablauf geprüft; Zertifikatfingerprint mit bestehendem Apple-Zertifikat abgeglichen. Quellprojekt-Dateibaum vor und nach Transfer per Git-Tree-SHA identisch, Originalsecret-Metadaten unverändert, temporärer Workflow/Transferzugang entfernt. Keine Secretwerte lokal heruntergeladen oder als Artifact ausgegeben.

Aktueller MaJu-Signierungsweg importiert das vorhandene P12 (auch Legacy-OpenSSL-Export unterstützt), prüft Schlüssel/Team/Gültigkeit und findet genau das Zertifikat bei Apple wieder. Keine Certificate.create-/Revoke-Aktion mehr. Nur eigenes MaJu-Profil darf erstellt werden. Neue Ruby-Tests für P12-Roundtrip und Ablehnung eines falschen Passworts bestanden; Syntax und actionlint erfolgreich. Signierter Build/Upload nach diesem Wechsel noch nicht bestätigt.


## Intel-Runner auf ausdrücklichen Nutzerwunsch

Deployment #5 (48577834903) hatte verify erfolgreich abgeschlossen; ios wartete noch queued auf macos-26. Keine Diagnose, dass zwingend Überlastung die Ursache ist. Auf Nutzerwunsch wird der macOS-Job auf den Standardrunner **macos-26-intel** umgestellt, mit Prüfung auf x86_64 sowie weiterhin Xcode >=26. Das ändert die Buildmaschine, nicht das ARM64-iPhone-Geräteziel. Keine kostenpflichtigen Large-/XL-Runner. Neuer Intel-Build noch nicht bestätigt; vorhandene x86_64-darwin-/ruby-Lockfile-Plattformen bleiben unverändert.


## Bildgenerierung: erste native Implementierung (Gerätetest offen)

Offline-CoreML-Bridge mit Apple StableDiffusion, gepinnter Referenzmodell-ZIP/SHA256, gesicherter Installation, Fortschritt/Abbruch und LLM-Entladen integriert. Konfigurierbarer expliziter Cloud-Bilddienst (PNG-Base64) hinzugefügt. Details, Grenzen und ausstehende Abnahme: OFFLINE-BILDER.md. TypeScript, acht JS-Tests, Expo-Prebuild und lokale Ruby-Xcodeprojektintegration bestanden. Keine Swift-Kompilierung oder Offline-Bildgenerierung auf dem iPhone bestätigt.


## Chatmodell ersetzt — iPhone16Pro

Auf expliziten Nutzerauftrag werden beide bisherigen Textmodelle aus der Auswahl entfernt. Einziges neues Modell: unverändertes Qwen3.5 4B als Unsloth Q5_K_M, 3143656608Bytes, Revision e87f176479d0855a907a41277aca2f8ee7a09523, SHA2568814232b85594dcd46c50e5b8b29324a7efe9e746edbe8a3d1df3d3fce7aad39 (HF-LFS-Metadaten geprüft). Kein pauschaler Nachweis „bestes Modell“. Neue Datei muss heruntergeladen und geprüft werden. Beim Start löscht eine explizite Dateinamen-Allowlist nur die beiden alten Textgewichte im Textmodellverzeichnis; Chats und separates Bildmodell bleiben erhalten. 8192Kontext und maximal5000Ausgabetokens bleiben. RAM/Qualität/Geschwindigkeit des neuen Q5-Modells auf dem Gerät ungetestet. Keine zusätzliche Visionfunktion durch den GGUF-Wechsel.


## Chatmodell: höherpräzise abliterierte Variante

Auf Nutzerauftrag ersetzt Huihui Qwen3.5 4B Abliterated i1-Q5_K_M das unveränderte Qwen4B-Q5. Kein absolut bestes/garantiert unzensiertes Modell behauptet. Dateiname Huihui-Qwen3.5-4B-abliterated.i1-Q5_K_M.gguf, 3108759104Bytes, Repository mradermacher/Huihui-Qwen3.5-4B-abliterated-i1-GGUF, Revision d9b9a9650c8c52635ab327bb8ceea77bc705e6d7, SHA256c91451cb04f87b7e7b0efc2dc649ddbe90a03bd39cf067924137636c5312d489. Metadaten live über HF API geprüft. Abliteration ist eine Modelländerung und kann Qualität beeinflussen, Ablehnungen bleiben möglich. Neuer iPhone16Pro-Gerätetest ausstehend. Originales Qwen-Q5 wird wie bereits freigegebene alte Modelle anhand exakten Dateinamens aus dem Textmodellordner entfernt; Chatdateien und Bildmodell bleiben unverändert. Kontext8192/max5000Ausgabe unverändert.


## XL-Rücknahme nach Gerätetest

Nutzer berichtet RealVisXL lief, Bilder aber noch schlechter. Auf expliziten Wunsch vollständig aus der aktuellen App entfernt, schnelles RealisticVision5.1 beibehalten. Drei Bildimplementierungsdateien gezielt aus letztem Pre-XL-Commit wiederhergestellt, keine Rücknahme anderer Funktionen. Exakte XL-Installations-/Cachepfade und Einstellungskey werden beim Start bereinigt. Bildresultate/Chats/Chatmodell/RealisticVision bleiben erhalten. Native CI und aktualisierter Upload danach separat bestätigen.
