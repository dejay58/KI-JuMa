# MaJu

Privater nativer iPhone-Chat mit optionalem Arena-Power-Modus. Öffentlicher Quellcode, keine öffentlichen Zugangsdaten.

**Anleitung:** [START-HIER.md](START-HIER.md) · **Prüfstatus:** [TESTSTATUS.md](TESTSTATUS.md)

## Funktionen im Quellcode

- React Native / TypeScript / llama.rn; Ziel iPhone 14 (6 GB RAM).
- GGUF-Downloads mit festen Revisionen, exakten Bytegrößen und SHA-256.
- Leicht: LFM3 1.7B Q4_K_M (~1,10 GB); Stark: Huihui Qwen3.5 4B i1-IQ3_M (~2,16 GB).
- Kontext 2048, native Tokenzählung, Streaming, Stoppen und nur ein geladenes Modell.
- Lokale Chats und bewusst getrennter Arena-Cloud-Chat; kein automatischer Cloud-Fallback.
- Arena-Key wird vom Nutzer in der App eingegeben und in iOS Keychain gespeichert, nicht eingebaut.

## GitHub-only

Keine lokale Node-/Xcode-Installation und kein EAS-Konto erforderlich. Node/Ruby/Xcode laufen auf GitHub Actions; Expo ist nur SDK/Prebuild-Werkzeug.

Workflow nur manuell vom Standardbranch:

- **native-check**: native Gerätekompilierung ohne Apple-Secrets und ohne Signierung.
- **testflight**: vorhandenes Distribution-P12 aus Secrets verwenden, eigenes MaJu-Profil erzeugen/abrufen, signieren und zu Apple hochladen. Im aktuellen Weg niemals Zertifikate neu erstellen/widerrufen. Details: [APPLE-SETUP.md](APPLE-SETUP.md).

Keine Signierungs-Branches, keine Zertifikate oder privaten Projektnotizen im Repository, nur lesender GITHUB_TOKEN. Keine IPA-Artifacts. Bei Public besonders auf Workflow-Änderungen achten; Signing-Environment schützen und niemals untrusted PR-Code mit Secrets ausführen. Details und benötigte Variablen/Secrets in START-HIER.md.

## Status / Grenzen

Quellcode-Tests, Expo-Prebuild und JS-Bündelung wurden lokal geprüft. **Nativer GitHub-Gerätebuild ohne Signierung unter Xcode 16.4 bestätigt.** Auch der Xcode-26-Build ist bestätigt; Apple-Signierung, TestFlight-Upload und iPhone-Inferenztest stehen noch aus. Der erste erfolgreiche Kompilierungstest ist noch kein Beweis für ausreichenden RAM oder Modellkompatibilität.

Downloads derzeit nur im Vordergrund und ohne dauerhafte Wiederaufnahme. Chatdateien mit iOS-Dateischutz, vom iCloud-Backup ausgeschlossen; keine zusätzliche DB-Verschlüsselung, Face ID oder Exportfunktion. Keine Telemetrie/OTA-Updates vorgesehen. Bekannte npm-Audit-Befunde siehe TESTSTATUS.md/AUDIT.json: privater Machbarkeitstest, kein produktionsreifer Release.

## Entwicklung / Quellen

Node 22.16.0, Ruby 3.3; package-lock.json und Gemfile.lock verwenden. `npm run typecheck`, `npm test`. Native Projekte via Expo Prebuild generieren; nicht versionieren.

Keine Gewichte im Repository. Modellartefakte und Hashes unter src/models.ts:

- https://huggingface.co/mradermacher/Huihui-Qwen3.5-4B-abliterated-i1-GGUF — Apache-2.0 laut Modellrepository.
- https://huggingface.co/Vortecks/LFM3-1.7B-Heretic-Abliterated-GGUF — LFM Open License v1.0 laut Modellrepository.
- https://github.com/mybigday/llama.rn — gepinnte Vorabversion 0.13.0-rc.13.
- https://platform.arena.ai/docs/api — Cloud-API.

Vor Weiterverteilung jeweilige Lizenzen/Nutzungsbedingungen prüfen. Abliteration garantiert weder Richtigkeit noch jede gewünschte Antwort. Keine öffentliche App-Store-/Compliance-Freigabe.
