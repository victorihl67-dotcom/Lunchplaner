# Lunchplaner 🥗

Essensplaner als Web-App fürs Handy, mit zwei Modi:

- **🧊 Kühlschrank-Modus:** Foto vom Kühlschrank machen (KI erkennt die Lebensmittel) oder Zutaten eintippen. Die App zeigt, was du sofort kochen kannst, was mit 1–2 Zutaten mehr geht, und plant die nächsten Tage samt Einkaufsliste.
- **💶 Budget-Modus:** Plan für 5 Tage (einstellbar) mit Einkaufsliste für dein Budget und deinen Supermarkt, inklusive Preisvergleich zwischen Aldi, Lidl, Penny, Netto, Kaufland, Rewe und Edeka.

## Nutzen

Die App läuft über Render: **https://lunchplaner.onrender.com** (Einrichtung über `render.yaml`).

Auf der Startseite steht, wie man sie auf den Homebildschirm legt (iPhone: Safari → Teilen → „Zum Home-Bildschirm“; Android: Chrome → ⋮ → „App installieren“). Danach läuft sie wie eine App und auch offline.

## Gut zu wissen

- **Daten** bleiben nur im Browser auf deinem Gerät (kein Login, keine Datenbank). In den Einstellungen gibt es Backup speichern/laden.
- **Foto-Erkennung und „Mit KI planen“** brauchen einen eigenen Anthropic-API-Key (console.anthropic.com), den du in den Einstellungen einträgst. Er bleibt auf dem Gerät und geht nur an api.anthropic.com. Ohne Key funktioniert alles andere mit der eingebauten Rezeptsammlung (36 Gerichte).
- **Preise sind Schätzwerte** (typische Eigenmarken-Preise, Stand Ende 2026), keine Live-Preise. Rechne mit ±15 %.

## Technik

Reines HTML/CSS/JavaScript ohne Build-Schritt. `js/data.js` enthält Zutaten, Preise und Rezepte, `js/planner.js` die Planungslogik, `js/ai.js` die Claude-Anbindung (gebündeltes `@anthropic-ai/sdk` in `vendor/`). `sw.js` sorgt für den Offline-Betrieb; bei Änderungen die Cache-Version dort erhöhen.
