# Bildgenerierung — technische Vorprüfung

Status: **Recherche abgeschlossen, noch keine Bildgenerierung in MaJu implementiert.**
Der bestehende Textchat bleibt unverändert. Kein neuer TestFlight-Build nur für diese Datei.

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

## Was für eine echte Integration noch fehlt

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
