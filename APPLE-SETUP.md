# MaJu — aktueller TestFlight-Signierungsweg

## Bereits bestätigt

- Nativer unsignierter iOS-Build unter Xcode 16.4 und anschließend Xcode 26 erfolgreich.
- BUNDLE_ID, APPLE_TEAM_ID und ASC_APP_ID eingerichtet.
- Apple-API-Zugang zur MaJu-App geprüft.
- Wegen Apples Zertifikatskontingent wird **kein neues Distribution-Zertifikat** erstellt.
- Auf ausdrückliche Freigabe wurde ein bestehendes P12 samt Passwort aus einem anderen eigenen Projekt direkt als verschlüsselte MaJu-Secrets übernommen. Keine privaten Werte in Repository, Logs oder Artifacts. Das andere Projekt und seine Originalsecrets wurden nicht verändert; der temporäre Transferworkflow wurde wieder entfernt.
- Ein **eigenes** Provisioning-Profil für MaJu wird bei Apple abgerufen/erstellt, nicht das Profil der anderen App übernommen.

## Benötigte Repository-Secrets

| Name | Inhalt |
|---|---|
| `ASC_KEY_ID` | Apple-Team-API-Key-ID |
| `ASC_ISSUER_ID` | Apple Issuer ID |
| `ASC_KEY_P8` | Vollständiger P8-PEM-Text |
| `IOS_P12_BASE64` | Base64 des vorhandenen Distribution-P12 einschließlich privatem Schlüssel |
| `IOS_P12_PASSWORD` | Dessen Passwort (kann bei entsprechend exportiertem P12 leer sein) |

Diese Secrets sind nach dem autorisierten Transfer vorhanden. Secretwerte nicht im Chat oder in Dateien veröffentlichen. Base64 ist keine Verschlüsselung. Das früher angelegte `IOS_SIGNING_KEY_PEM` wird im aktuellen Importweg nicht verwendet; es wird nicht automatisch gelöscht/rotiert. Keine weiteren Zertifikate erzeugen oder existierende widerrufen.

## Workflow

GitHub → Actions → **MaJu — GitHub zu TestFlight → Run workflow → main → testflight**.

Der Job:
1. Prüft P12/Passwort, passenden privaten Schlüssel und Zertifikatgültigkeit.
2. Findet genau dieses Zertifikat bei Apple ausschließlich lesend wieder. Falls nicht, Abbruch statt Neuausstellung.
3. Prüft Team und erzeugt/holt nur das MaJu-Profil für dessen Bundle ID.
4. Signiert, archiviert und lädt die App zu Apple hoch.
5. Entfernt temporäre Signierungsdateien und Keychain soweit möglich; gehosteter Runner wird danach verworfen. Keine öffentlichen IPA-/Signing-Artifacts.

Noch nicht bestätigt: erfolgreicher signierter Export, Apple-Upload, TestFlight-Verarbeitung, Installation und Offline-Inferenz. Die erfolgreiche native Kompilierung allein beweist dies nicht.

## Schutz der Signierungsumgebung

Settings → Environments → **apple-signing** öffnen/erstellen. Soweit verfügbar Reviewer auf dich selbst setzen, nur main als Deployment-Branch erlauben; Selbstfreigabe für ein Einpersonen-Team nicht sperren. Wenn der Run wartet: **Review deployments → apple-signing → Approve and deploy**.

Der verwendete Token konnte diese Environment-Schutzregeln nicht konfigurieren (HTTP403). Eingerichtete Reviewer-Regeln sind deshalb nicht bestätigt. Repository-Secrets sind auch für andere berechtigte Workflows erreichbar; langfristig möglichst direkt in das geschützte Environment verschieben. Nur vertrauenswürdige Workflowänderungen ausführen, niemals fremden PR-Code mit Secrets.

## Nach erfolgreichem Upload

App Store Connect → MaJu → TestFlight. Verarbeitung abwarten, fehlende Angaben/Export-Compliance wahrheitsgemäß beantworten, interne Gruppe anlegen, dich als Tester hinzufügen, Build zuweisen und Einladung in TestFlight auf dem iPhone annehmen. Keine öffentliche App-Veröffentlichung nötig. TestFlight-Builds sind 90 Tage gültig.

Danach zuerst Leicht, dann Stark testen: Download, Laden, echte gestreamte Antwort, Stoppen und vollständiger App-Neustart im Flugmodus/WLAN aus. Speicher- und Wärmeverhalten auf iPhone 14 prüfen.

## Sicherheit

- Keine Apple-Zertifikate anderer Projekte ohne gezielte Freigabe widerrufen.
- Im Chat/als Anhang offengelegte API-/GitHub-Keys nach Einrichtung ersetzen bzw. widerrufen.
- Keine Schlüssel/P12/Profile in öffentliche Repositorys, Release-Dateien oder Artifacts.
- Keine private Projektgedächtnisdatei in Uploads/ZIPs.
