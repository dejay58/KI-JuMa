# MaJu zu TestFlight — nur noch Apple-Zugang hinterlegen

## Bereits vorbereitet

- Repository öffentlich, BUNDLE_ID / APPLE_TEAM_ID / ASC_APP_ID gesetzt.
- Erster nativer Kompilierungstest unter Xcode 16.4 erfolgreich.
- Aktueller Workflow nutzt **macos-26** mit Xcode-/SDK-Prüfung (mindestens 26); neuer Lauf muss diese Umgebung erst bestätigen.
- Ein dauerhafter RSA-Signierschlüssel wurde sicher als Repository-Secret **IOS_SIGNING_KEY_PEM** hinterlegt. Das ist nicht dein Apple-API-Key. Nicht löschen/ersetzen: Er erlaubt die Wiederverwendung desselben Zertifikats auf neuen Runnern.
- Workflow kann mit dem Apple-Team-Key das passende Apple-Distribution-Zertifikat und Profil selbst erstellen/abrufen, signieren und zu TestFlight hochladen.
- Keine P12-Datei auf deinem Windows-PC und kein manuelles Profil-Exportieren nötig. Kein zweiter GitHub-PAT im Workflow, kein öffentlicher Signierungsbranch.

## 1. Apple-Team-API-Key erstellen — diesen Schritt selbst bei Apple ausführen

1. https://appstoreconnect.apple.com öffnen, selbst anmelden.
2. **Benutzer und Zugriff → Integrationen → App Store Connect API**.
3. Falls nötig als Account Holder API-Zugang freischalten.
4. **Team Keys** öffnen, nicht Individual Keys.
5. `+` / **Generate API Key**.
6. Name z. B. **MaJu GitHub Signing**.
7. Für die automatische Erstellung eines Distribution-Zertifikats benötigt dieser Weg **Admin**-Berechtigung. Der Key ist teamweit wirksam, nicht auf MaJu allein beschränkbar. Wenn du diese Rechte nicht bei GitHub hinterlegen möchtest: hier stoppen und stattdessen einen manuellen Zertifikatsweg vereinbaren.
8. Erstellen. **Key ID** und **Issuer ID** notieren.
9. Private `.p8`-Datei einmalig herunterladen und sicher außerhalb deines Projektordners speichern.

Kein Apple-Passwort und kein 2FA-Code an den Assistenten oder in GitHub-Dateien weitergeben. Den P8-Schlüssel ebenfalls nicht im Chat senden.

## 2. Genau drei GitHub-Secrets speichern

Öffne https://github.com/dejay58/KI-JuMa/settings/secrets/actions .

Jeweils **New repository secret** wählen:

| Name exakt | Wert |
|---|---|
| **ASC_KEY_ID** | Key ID des Apple-Team-Keys |
| **ASC_ISSUER_ID** | Issuer ID auf der Apple-API-Seite |
| **ASC_KEY_P8** | Vollständiger Inhalt der heruntergeladenen P8-Datei |

Für das dritte Secret die `.p8`-Datei mit Windows-Editor öffnen (nicht ins Repository ziehen), alles kopieren, einschließlich `-----BEGIN PRIVATE KEY-----`, sämtlicher Zeilen und `-----END PRIVATE KEY-----`, und nur in das GitHub-Secret-Feld einfügen. Kein Base64 und kein Dateipfad. Speichern.

Das bereits angelegte **IOS_SIGNING_KEY_PEM** nicht verändern. Die drei alten manuellen P12-/Profil-Secrets werden nicht mehr benötigt.

## 3. Signierungsumgebung schützen

Repository → **Settings → Environments → New environment → apple-signing** (oder vorhandene Umgebung öffnen).

Soweit die GitHub-Oberfläche es anbietet:

- **Required reviewers**: dich selbst (`dejay58`) hinzufügen.
- **Prevent self-review** nicht aktivieren, wenn du als Einzelperson deine eigenen Läufe freigeben musst.
- **Deployment branches and tags**: nur Branch **main**, keine Tags/Forks/PR-Branches.
- Speichern.

Der verwendete Projekt-Token konnte die Environment-Verwaltung nicht per API ausführen (HTTP 403). Daher sind diese Freigaberegeln **nicht als erledigt bestätigt**. Die Repository-Secrets selbst sind nicht im Quellcode sichtbar. Allerdings könnte schädlich veränderter Workflow-Code sie bei einem autorisierten Lauf auslesen: vor Secret-Freigabe immer nur vertrauenswürdigen Stand von main verwenden, niemandem unnötig Repository-Schreibrechte geben. Die Umgebung schützt diesen Workflow-Job; zusätzliche Repository-Secrets können grundsätzlich auch von anderen berechtigten Workflows benutzt werden. Langfristig ist das Verschieben dieser vier Secrets direkt in das geschützte Environment sinnvoll, sobald der Zugriff dafür verfügbar ist.

## 4. Weitergeben ohne Geheimnisse

Wenn die drei Secrets gespeichert und die Umgebung geschützt sind, im Chat nur sagen: **„Apple-Secrets hinterlegt.“** Keine Werte senden.

Dann kann der Assistent den Workflow **testflight** starten. Falls GitHub „Waiting for review“ zeigt: Run öffnen → **Review deployments → apple-signing → Approve and deploy**.

Du kannst ihn auch selbst unter Actions → MaJu — GitHub zu TestFlight → Run workflow → main → **testflight** starten.

## 5. Was automatisch passiert und was nicht

Der Runner:

1. Sucht ein noch gültiges Apple-Distribution-Zertifikat zu deinem dauerhaften Schlüssel.
2. Erstellt nur bei Bedarf ein passendes neues Zertifikat; widerruft niemals andere Team-Zertifikate. Bei vollem Zertifikatskontingent wird gestoppt.
3. Holt/erstellt ein passendes App-Store-Provisioning-Profil für com.dejay58.maju.
4. Importiert das temporäre P12/Profil auf dem kurzlebigen Runner, prüft Team/Bundle, signiert und lädt die IPA zu Apple hoch.
5. Speichert keine Signierschlüssel im Repository oder öffentlichen Artifacts.

API-Rollen, Profile/Entitlements, Zertifikatslimits und Apple-Validierung sind erst im tatsächlichen Lauf überprüfbar. Dieser Weg wurde noch nicht mit deinen Apple-Zugängen ausgeführt. Apple kann weitere Angaben/Verträge verlangen. Bei Profilfehlern insbesondere Increased Memory Limit / Extended Virtual Addressing prüfen, nicht Zertifikate wahllos widerrufen.

Nach Upload verarbeitet Apple den Build. In **App Store Connect → MaJu → TestFlight** musst du gegebenenfalls Export-Compliance wahrheitsgemäß beantworten, eine interne Gruppe anlegen, dich hinzufügen und den Build zuweisen. TestFlight installiert danach die App. Ein Build-/Upload-Erfolg ist noch kein Nachweis, dass die KI auf dem iPhone stabil läuft: Flugmodus-Test mit beiden Modellen bleibt erforderlich.

## Sicherheit

- Offengelegten GitHub-PAT nach Abschluss widerrufen.
- Apple-Admin-Key bei Verdacht sofort widerrufen; neue Schlüssel wieder nur als Secrets hinterlegen.
- Dauerhaften iOS-Signierschlüssel nicht bei jedem Lauf wechseln, sonst entstehen unnötige Apple-Zertifikate.
- Keinen privaten `.private/`-Ordner, Token, P8, P12 oder Signierschlüssel ins öffentliche Repository/ZIP aufnehmen.
- Xcode-26-Anforderung: https://developer.apple.com/news/?id=ueeok6yw
