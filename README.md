# Finanztracker

Persönliches Haushaltsbuch fürs Handy. Läuft komplett im Browser, ohne Build und ohne Server. Alle Daten bleiben auf dem Gerät.

## Aufs Handy bringen

Die App muss über https laufen, zum Beispiel mit GitHub Pages: **Settings → Pages → Deploy from a branch**, Ordner `/ (root)`. Danach die Adresse in Chrome auf Android öffnen und im Menü **Zum Startbildschirm hinzufügen** wählen. Ab dem ersten Start geht sie auch offline.

## Gut zu wissen

- **Daten:** liegen nur im Speicher von Chrome auf diesem Handy. Wer die Websitedaten löscht, löscht auch das Haushaltsbuch. Deshalb regelmäßig sichern.
- **Kein Zugangsschutz:** Wer das entsperrte Handy hat, kann die App öffnen.
- **Showcase:** Unter Analyse → Einstellungen. Zeigt ein erfundenes Haushaltsbuch aus einem eigenen Speicherbereich. Die echten Daten werden so lange weder gelesen noch geändert, auch nicht nach einem Neustart.
- **Haiku:** Einsortieren und Auswertung brauchen einen eigenen Anthropic-API-Key, der in den Einstellungen eingetragen wird. Er steht weder im Code noch in der Sicherung. Gesendet wird nur auf Knopfdruck: beim Einsortieren Titel und Betrag der offenen Käufe, bei der Auswertung Summen, die teuersten Käufe und die Fehlkäufe.
- **Start:** Gezählt wird ab Januar 2027 (`START` in `js/store.js`). Buchungen davor bleiben gespeichert, zählen aber nirgends mit.
- **Änderungen** an Gehalt, Fixkosten und Budgets gelten ab dem aktuellen Monat, ältere Monate bleiben, wie sie waren.

## Entwickeln

```
npm start   # http://localhost:8080
npm test    # Rechenlogik prüfen
```

| Datei | Inhalt |
| --- | --- |
| `js/calc.js` | Rechenlogik |
| `js/store.js` | Speichern, Startdaten, Prüfung von Sicherungen |
| `js/views.js` | Alle Ansichten |
| `js/app.js` | Navigation, Eingaben, Aktionen |
| `js/showcase.js` | Erfundene Daten und Beispielantworten zum Vorzeigen |
| `js/haiku.js` | Anfragen an Haiku |
| `sw.js` | Offline-Betrieb. **Bei jeder Änderung `CACHE` hochzählen**, sonst bleibt auf dem Handy die alte Version. |

Schrift: [Geist](https://github.com/vercel/geist-font), SIL Open Font License.
