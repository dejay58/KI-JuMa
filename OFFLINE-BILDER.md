# Bildgenerierung — technische Vorprüfung

Status: **Native Offline- und Cloud-Implementierung vorhanden; echter iOS-Build und iPhone-Test noch offen.**
Textchat bleibt erhalten, wird im Bildmodus aber vollständig entladen. Kein nachgewiesenes Offline-Testbild auf dem iPhone14 bisher.

## Getroffene Nutzerentscheidungen

- Lokale Bilder und separat aktivierbarer Cloud-Bilddienst gewünscht.
- Cloud: konfigurierbarer OpenAI-kompatibler Bilddienst (URL, Modell, API-Key direkt in der App; niemals im Quellcode).
- Reihenfolge: **Offline zuerst prüfen**, nicht Cloud zuerst veröffentlichen.
- Möglichst wenig Inhaltsfilter gewünscht; keine Zusage „garantiert unzensiert“. Anbieterregeln und Modelllizenzen bleiben verbindlich.

## Konkreter Offline-Kandidat

- Apples `ml-stable-diffusion`, Swift-Produkt `StableDiffusion`, mit Core ML und Neural Engine.
- Referenzmodell: `apple/coreml-stable-diffusion-v1-5-palettized`, 6-Bit, kompilierte `split_einsum_v2`-Variante.
- Ziel: zunächst 512×512, ein Bild pro Auftrag, 20 Schritte, `reduceMemory: true`, `.cpuAndNeuralEngine`.
- Bildmodus ab iOS17, Textchat muss auf bisherigen unterstützten Versionen erhalten bleiben.
- Dies ist eine Referenz für Technik/Leistung, keine Empfehlung für ein spezifisch „unzensiertes“ Modell.
- Pipeline-Code und Modellgewichte haben getrennte Lizenzen. Apples aktuelle Code-Lizenz ist MIT; Modelllizenz vor Weitergabe gesondert prüfen.

## Primärquellen

- https://github.com/apple/ml-stable-diffusion
- https://huggingface.co/apple/coreml-stable-diffusion-v1-5-palettized
- https://huggingface.co/blog/fast-diffusers-coreml

Apples README enthält iPhone14-Benchmarks für komprimierte Stable-Diffusion-Modelle und empfiehlt `reduceMemory` auf iOS. Diese fremden Messungen sind **keine MaJu-Gerätetests**. Keine Zusage konkreter Sekundenwerte, maximaler RAM-Nutzung oder garantierter Stabilität.

## Implementierter Umfang und verbleibende Abnahme

1. Native Swift/RN-Bridge mit dauerhaftem Auftragszustand, Hintergrund-Warteschlange, Fortschritt und Abbruch.
2. Xcode-/Expo-Prebuild-Integration des Swift-Pakets, festgelegte Revision und überprüfbare Abhängigkeiten.
3. Modellmanifest mit festgelegter Repositoryrevision, konkreter Dateigröße und SHA256; resumierbarer Download, freier Speicher, sichere Archivextraktion (kein Zip-Slip), Lizenzanzeige. Aktuell kein ungeprüfter automatischer Download.
4. Ausschließlicher Zugriff auf die KI-Engines: vor Bildern Textgenerierung stoppen und llama-Kontext vollständig freigeben. Nicht Textmodell und Diffusion gleichzeitig im RAM halten.
5. Pipeline bei Abbruch/Fehler/Speicherwarnung wieder freigeben; erneutes Laden des Chatmodells erst nach expliziter Auswahl.
6. Ansicht „Bilder“ mit Prompt, Offline/Cloud-Auswahl, Downloadzustand, Fortschritt, Stoppen, Ergebnis und Teilen. Keine Scheinfunktion.
7. Cloud: nur nach explizitem Auftrag URL/Prompt an gewählten Anbieter senden. HTTPS, Schlüssel sicher speichern, Anbieterantwort/Fehler/Timeouts behandeln. Kein stiller Fallback von offline zu cloud. Kompatible API bedeutet nicht, dass jeder Dienst oder jedes Modell funktioniert.
8. Native Kompilierung über den bestehenden Intel-Runner; anschließend echter iPhone14-Test: Download, Modellvalidierung, Flugmodus nach Neustart, Bildgenerierung, Abbruch, Speicher-/Wärmeverhalten, Wechsel zurück zum Chat.

## Freigabekriterien

Eine kompilierende App oder ein erzeugtes Testbild in einer anderen App reicht nicht. Erst ein lokal in MaJu auf dem iPhone14 erzeugtes Bild im Flugmodus bestätigt Offline-Inferenz. Ohne diesen Nachweis bleibt die Funktion als experimentell/ungetestet gekennzeichnet. Große Modelle gehören nicht ins GitHub-Repository; Signaturmaterial und private Projektdateien niemals hochladen.


## Erste Implementierung

- `native/MaJuImages.swift`: echte Apple StableDiffusionPipeline, CPU+Neural Engine, reduceMemory, 20 DPM-Solver-Schritte, ein Bild; Engine wird nach jedem Auftrag entladen. Fortschritt, kooperativer Abbruch, eigener serieller Worker.
- `native/MaJuImagesBridge.m` und `scripts/integrate-images.rb`: React-Native-Bridge, festgelegte Apple-Revision ea2805dc1945be20561c77e5f6d1d9a5a637cda2 und ZIPFoundation0.9.19 im generierten Xcode-Projekt. Aufruf im GitHub-Workflow nach Prebuild. Transitive Swift-Abhängigkeiten noch nicht vollständig per eingecheckter Package.resolved fixiert.
- `src/ImageStudio.tsx`: eigene Ansicht, Offline/Cloud strikt getrennt, LLM vor Öffnen freigegeben. Kein Fallback/Chatversand. Modell-ZIP an HF-Revision04a6a0bdd66fb8da470c14e56d762343ef579d88 gebunden, 1565721769Bytes, SHA25649a6ac1f62e12a2b3e426730d686fa466e30cba11c03b85305775714fb9814ec aus HF-LFS-Metadaten. Native Prüfung vor Installation, Zip-Slip/Symlink-/Größenschutz, Mindestfreispeicher6GB, Lizenzzustimmung. Download muss bei Abbruch neu begonnen werden (kein Resume).
- Offline-Pipeline ohne zusätzlichen SafetyChecker, auf ausdrücklichen Nutzerwunsch. Keine Zusage beliebiger Modellausgaben; Modelllizenz gilt unverändert.
- Cloud: HTTPS-Basis-URL, API-Key in Keychain, Modell-ID. OpenAI-kompatibler POST /images/generations, size512x512, n1, response_format b64_json. Ausschließlich PNG-Base64-Antworten unterstützt, keine fremden URL-Downloads. Nicht jeder Anbieter unterstützt diese Kombination. Prompt geht nur nach Einzelbestätigung raus; Negativprompt nur offline. Kosten können trotz Abbruch entstehen.
- PNG-Ergebnisse im privaten App-Speicher, iCloud-Backup für Bildordner ausgeschlossen; Ergebnis teilbar. Noch keine Galerie, kein automatischer Fotos-Zugriff. Texte/Modelle werden nicht ins Bildmodell hineinkopiert.
- Hintergrundwechsel bricht laufende Arbeit ab, vollständiges Speichermanagement benötigt Gerätetest. Abbruch ist zwischen Schritten/Archivdateien kooperativ, nicht mitten in einer CoreML-Operation.
- Lokal geprüft: TypeScript, vorhandene acht JS-Tests, Expo-iOS-Prebuild, Ruby-Syntax, actionlint sowie xcodeproj-Integration samt existierender Quelldateireferenzen. Swift-Kompilierung und echte Inferenz lassen sich in dieser Linux-Umgebung nicht bestätigen.

Keinen Installations-/Generierungserfolg auf dem Gerät aus diesen Quellcode-Prüfungen ableiten. Größen-/RAM-Annahmen müssen praktisch geprüft werden. Der neue TestFlight-Lauf ist die nächste Prüfung, kein vorweggenommener Erfolg.


## Aktueller Modellwechsel: Realistic Vision5.1

Das allgemeine Apple-SD1.5-Modell wird durch einen auf Fotorealismus spezialisierten SD1.5-Finetune ersetzt. Keine Behauptung eines universell besten Modells oder garantierter korrekter Anatomie.

Quelle: https://huggingface.co/darkmaniac7/TokForge-RealisticVision-5.1-CoreML-6bit

- Ursprung: SG161222/Realistic_Vision_V5.1_noVAE; CoreML-Konvertierung vom genannten Uploader, nicht Apple. Angaben zu Qualität/Kompatibilität sind noch nicht durch MaJu-Gerätetests bestätigt.
- Revision ed55e30907cca99fa89521d24a00612688fe3af2, ZIP RealisticVision-5.1_palettized_split_einsum_v2_compiled.zip
- Größe916522756Bytes, SHA256f39611acf39178af4f13e5c29205f80a48dc92d8a78c63fcbc0bad203d6fc87e aus HF-LFS-Metadaten.
- 6bit, SPLIT_EINSUM_V2, CPU+NeuralEngine, fest512x512; bisherige Pipeline bleibt. Lizenz CreativeML OpenRAIL-M, Modellkarte und Lizenzzustimmung vor Download verlinkt.
- Neuer nativer Modellordner und neue lokale Einstellungskennung verhindern, dass das alte Modell irrtümlich als installiert gilt. Vorhandene Ergebnisse bleiben erhalten. Alter generischer Modellordner wird erst nach erfolgreicher Installation entfernt, um den belegten Speicher wieder freizugeben.
- Startprofil30Schritte/CFG7, Negativprompt gegen Unschärfe/Verformungen; Einstellungen weiterhin editierbar. Kein Nachweis, dass30Schritte optimal sind.
- 917MB müssen auf dem Gerät einmal neu heruntergeladen werden. Kein Modelldownload über die Buildpipeline, keine Gewichte im öffentlichen Repository.


## Zusätzlicher Qualitätsmodus: RealVisXL5.0

RealisticVision5.1 bleibt unverändert als schneller Offline-Modus verfügbar; kein automatisches Löschen dieses Alternativmodells durch XL-Installation/Entfernung.

XL-Quelle https://huggingface.co/BulentOngun/coreml-realvisxl-v5 , feste Revision2d4973a06f992150c4c52cd7c21c5ad8839b4ad1. Modellkarte: RealVisXL5.0-Finetune,768x768,6bit,SPLIT_EINSUM,fp16-fixVAE,CreativeML OpenRAIL++-M. Keine Qualitäts-/Filterfreiheits-/Stabilitätsgarantie aus der Karte ableiten.

27 kompilierte Modell-/Tokenizerdateien, insgesamt2780540867Bytes, kein ZIP. Jede Datei ist in src/xlManifest.ts mit Größe/SHA256 festgelegt. LFS-SHA256 aus HF-Metadaten, kleine nicht-LFS-Dateien unabhängig geladen und SHA256 berechnet. Native Prüfliste identisch eingebettet, per Tests verglichen. Downloads einzeln sequenziell, vollständig geprüfte Dateien bei neuem Versuch wiederverwendet, native Vollprüfung vor atomarem Ordnerwechsel. Mindestens5GB freier Speicher verlangt, App muss im Vordergrund bleiben.

Eigene StableDiffusionXLPipeline mit zwei Textencodern und Chunk-UNet, reduceMemory=true,CPU+ANE. XL-konforme VAE-Skalierung0.13025,768px Größenkonditionierung. Zusätzlicher SafetyChecker nicht vorhanden/aktiviert; keine automatische Cloudübertragung. Start30Steps/CFG5.5, eigene gespeicherte XL-Einstellungen. Beide Bildmodelle können auf dem Speicher verbleiben, nur eine Engine je Auftrag, Freigabe nach Ende. Chatmodell vor Öffnen des Studios entladen. Status zeigt Schritte und verstrichene Sekunden.

Dieser Ausbau enthält **keine Inpainting-/Bereichskorrektur**. Dafür wäre eine zusätzliche Maskenoberfläche und geeignete Inpainting-Pipeline nötig. Lokale TypeScript-/Manifest-/bisherige JS-Prüfungen sind kein Nachweis von Swiftkompilierung oder funktionierender iPhone16Pro-Inferenz; native CI und Geräteabnahme stehen beim Einbau aus. Das größere Modell kann iOS-Speicherabbrüche/Wärme/lange Erstkompilierung verursachen. Keine Behauptung eines garantierten verbleibenden RAM-Budgets.


## Aktueller Stand: XL auf Nutzerwunsch entfernt

Der Nutzer hat RealVisXL auf dem Gerät ausprobiert und berichtet schlechtere Ergebnisse. Daher ist der zuvor beschriebene optionale XL-Modus wieder entfernt: UI, native XL-Pipeline/Bridge, Manifest und zugehörige Manifesttests. Die früheren XL-Abschnitte sind Implementierungshistorie, keine aktuelle Funktionsbeschreibung. RealisticVision5.1 bleibt als Offline-Bildmodell mit bestehenden Parametern verfügbar; Cloudmodus unverändert.

Beim ersten Start des Updates werden ausschließlich der bekannte Modellordner model-realvisxl-5, dessen festgelegter Cache-Downloadordner und der lokale XL-Parameterkey entfernt. Keine Löschung von Ergebnisbildern, Chats, Textmodell oder RealisticVision5.1. Die dauerhafte automatische Apple-Verarbeitungs-/Freigabeprüfung bleibt im Workflow erhalten.


## Aktuell: keine automatische Bildspeicherung

Auf expliziten Nutzerauftrag: Offline-PNG wird nur als data-URI im RAM an die Vorschau gegeben; Cloud-PNG-Base64 nur im RAM gehalten. Keine automatisch angelegten Bilddateien mehr. Vorschau bei Hintergrundwechsel, Schließen oder neuem Auftrag verwerfen. Die bisherigen app-eigenen Ordner MaJuImages/images und MaJuImages/cloud werden beim Start des Updates gezielt entfernt. Kein Zugriff auf bereits vom Nutzer nach Fotos/Dateien exportierte Kopien und keine Löschung auf Cloud-Anbieterservern.

Explizites Teilen über native UIActivityViewController mit UIImage direkt im RAM, ohne durch MaJu angelegte temporäre Bilddatei. Empfänger-/Systemdienste können bei bewusstem Export eigene Kopien erstellen; keine forensische RAM-/Systemcache-Löschgarantie. Bildmodelldateien, Downloads, Chats und sonstige Einstellungen sind hiervon nicht betroffen. Cloud-Anbieter können eigene Speicherregeln haben; die App kann deren Aufbewahrung nicht verhindern.


## Sichtbare Löschkontrolle

Die Bildansicht zeigt einen Live-Prüfbericht mit Anzahl/Bytes/Zeitpunkt für die zwei bekannten MaJu-Bildordner images und cloud, inklusive Unterordnern. „Erneut prüfen“ scannt neu. „Bildreste löschen und prüfen“ verwirft die aktuelle RAM-Vorschau, löscht exakt diese zwei Verzeichnisse und scannt anschließend unabhängig erneut. Erst ein erfolgreicher Nullbefund erzeugt die grüne0-Dateien-Anzeige. Lesefehler, unerwartete Pfade und fehlgeschlagene Nachprüfung werden nicht als erfolgreiche Löschung ausgegeben. Startup nutzt dieselbe geprüfte Routine.

Keine Aussage über beliebige Dateien außerhalb dieses klar bezeichneten Bereichs: Modelle, Chats, exportierte Fotos/Dateien, Cloudanbieter, Systemcaches und Backups werden nicht untersucht/gelöscht. Kein forensischer Löschbeweis. Bericht wird nicht hochgeladen oder als Datei gespeichert. Sechs neue Tests prüfen Rekursion, Lösch-Allowlist, Fehlerverhalten, fehlgeschlagene Löschverifikation und Pfadabweichungen.
