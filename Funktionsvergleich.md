# Atmosphere FX 0.10.0 für Foundry VTT 14

## Bedienkonzept für die Spielleitung

Ab 0.11.1 zeigt das Wettersymbol die Werkzeuge in der zweiten Symbolspalte. Die erste Entscheidung ist, ob der Effekt zur Szene gehört oder nur für einen Moment gebraucht wird. Eine dauerhafte Atmosphäre wird mit der Szene gespeichert. Live-Aktionen gelten auf den aktuell verbundenen Clients in dieser Szene und enden nach Ablauf der Dauer, beim Stoppen oder Verlassen der Szene.

| Aufgabe | Menüpunkt | Bedienung |
|---|---|---|
| Regen, Tiere, Glut und eigene Bilder bewegen | Partikeleffekte | Schalter aktivieren, Karte aufklappen, Parameter ändern |
| Den gesamten Karteneindruck ändern | Filtereffekte | Separates Fenster mit eigener Vorschau und Speicherung |
| Lichtkugel, Strahlen und Schatten setzen | Lichteffekte | Mittelpunkt, Radius, Bewegung, Farbe und Tageszeit wählen |
| Wasser, Feuer oder Magie auf eine Fläche legen | Flächen und Wasser | Bereich anlegen oder Region kopieren |
| Kamera, Tokens, Kacheln oder eine Einblendung animieren | Live-Effekte | Beispiel oder Aktion auswählen, lokal testen, starten oder als Makro speichern |
| Reihenfolge und Sichtbarkeit ändern | Ebenen verwalten | Unten, Mitte oder Oben sowie Reihenfolge −49 bis 49 und optional eine Szenenebene festlegen |
| Grenzen und Auslauf zeichnen | Bereiche | Kreis, Freihand, Vieleck, Einschluss, Aussparung, Regionenkopie |
| Wasser und Materialflächen erkennen | Kartenanalyse | Hintergrund auswerten, Vorschau kontrollieren und Fehler mit dem Pinsel korrigieren |
| Leistung anpassen | Leistung | Profil und Rechenweg lokal auswählen |
| Einstellungen wiederverwenden | Szenenmakro | Das Szenenmakro speichert das Hauptfenster und die Filtervorschau. Live-Makros verwenden die aktuelle Auswahl beim Ausführen. |
| Effekte beenden | Live-Effekte stoppen oder Partikel entfernen | Live-Stopp lässt die gespeicherte Atmosphäre bestehen. Der Papierkorb schaltet Partikel und Wasseroberfläche nach Bestätigung ab. |

## Vergleich mit den vier Referenzen

Grundlage sind die öffentlichen Paketbeschreibungen, die FXMaster-Dokumentation und die Beschreibung des Wasserverfahrens. Die Umsetzungen sind eigenständig. Die Tabelle vergleicht den vorgesehenen Funktionsumfang. Sie ist kein visueller Gleichwertigkeits- oder Kompatibilitätstest.

### FXMaster

| Funktion | Stand in Atmosphere FX |
|---|---|
| Wetter und Umgebung | Regen, Gewitter, Schnee, Schneesturm, Hagel, Nebel, Wolken, Wind, Sandsturm, Herbstlaub, Blasen, Sterne und Glut. Die fünf Grundwetterarten Regen, Gewitter, Schnee, Nebel und Sandsturm teilen sich weiterhin einen aktiven Platz. |
| Tiere | Vögel, Adler, Raben, Fledermäuse, Ratten, Spinnen, Frösche, Eidechsen, Schmetterlinge und Fische. Die neuen Adler und Fische sind prozedural gezeichnet. |
| Grundfilter | Überstrahlung, Farbstimmung, Wetterleuchten, alter Film mit Sepia, Unterwasser und Erdbeben. Nebel bleibt unter Wetter. Predator und die separate API-Verwaltung entfallen auf Wunsch. |
| Ebenen und Bereiche | Eigene Effektgruppen mit Sortierung und optionaler Einschränkung auf eine Foundry-Szenenebene. Kreis, Rechteck, Ellipse und Polygon einer Region lassen sich einmalig übernehmen. Keine dauerhaft synchronisierten Region-Behaviors oder freie Einsortierung zwischen Foundry-Raster, Tokens und Dächern. |
| Makros und Leistung | Szenenmakros, Live-Makros, lokale Profile und CPU/GPU-Optionen. Vorhandene Makros anderer Module benötigen weiterhin deren eigene Schnittstellen. |

### FXMaster+

| Funktion | Stand und Unterschiede |
|---|---|
| Strömung, Wellen, Strudel und Wasserlicht | Dezentes Glitzern als Standard. Bewegte Reflexe über der Karte. Manuelle Mittellinie oder automatische Achse aus dem ersten Wasserpolygon. Verzweigungen und Inseln brauchen manuelle Kontrolle. Keine physikalische Brechung der Kartentextur. |
| Eis, Lava, Feuer, Staub, Polarlicht | Animierte Flächen mit Farbe, Größe, Dichte, Tempo und Deckkraft. Keine Lava-Abkühlung, dynamische Feuerlichtquellen oder Simulation mehrerer Materialschichten. |
| Blitzschlag, Elektrizität und lebende Schatten | Prozedurale Linien, Entladungen und bewegte Schattenformen. Kein frei verdrahtetes Stromnetz und keine automatische Reaktion auf Token-Nähe. |
| Feuerwerk, Sommerlaub, Kirschblüten, Geister, Kristalle, Fische | Eigene Grundanimationen. Keine Sammlung aller Arten, Bodenablagerungen, Drachenflug oder Spuren hinter Tokens. Blütenvarianten teilen sich eine Karte. Wind verwendet die bestehende Windanimation. |
| Neon, Glitch, Sonnenlicht und Glühwürmchen | Konturfilter, Bildstörung, seitliches Licht oder Sonnenkugel und Partikel. Neon arbeitet mit Kontrastkanten statt einer Auswahl einzelner Quellfarben. |
| Eigene Partikel | Eine konfigurierbare Karte mit bis zu zwölf lokalen Bildpfaden, getrennt durch das Zeichen „&#124;“. Mehrere Konfigurationen lassen sich als Makros sichern. Keine unbegrenzte Bibliothek gleichzeitig aktiver benutzerdefinierter Typen. |
| Audio | Bis zu fünf lokale Tonspuren parallel auf einer Effektkarte, gemeinsame Lautstärke. Live-Aktionen mit Begleitton. Kein räumlicher Audiomischer, automatischer Playlist-Wechsel, Bewegungstrigger oder PSFX-Katalog. |

### FX Bus

| Funktion | Stand und Unterschiede |
|---|---|
| Token- und Kachelbewegung | Schweben, Kippen, Pendeln und Motorvibration. Verändert die Darstellung am Mesh. Kein Speichern geänderter Dokumentpositionen. |
| Verbindungen | Das erste ausgewählte Token wird mit weiteren ausgewählten Tokens oder Zielen verbunden. Energiefluss, Laser, Seil, Kette und Lichtbogen. Eine aktive Auswahlgruppe je Aktion. |
| Kamera und Nachbearbeitung | Erdbeben, Farbimpuls, Kamerarolle, Vignette, Farbversatz, Rauschen, Unschärfe, Nachziehbild, Bewegungslinien und Schwarzweiß. Das Nachziehbild verwendet versetzte Bildkopien ohne Speicherung vorheriger Frames. |
| Live-Auslösung | Vorschau, Dauer, Makro, Einzelstopp und Gesamtstopp. Keine nachträgliche Wiedergabe für später beitretende Clients. Der Live-Kanal ist für vertrauenswürdige Spielrunden ausgelegt. Die GM-Kennung im Modulereignis wird gegen die Nutzerliste geprüft, der Absender jedoch nicht unabhängig authentifiziert. |

### Canvas FX

| Funktion | Stand und Unterschiede |
|---|---|
| Einblendungen | Emoji-, Text- und Bildregen aus vier Richtungen, Großtext, Countdown, pulsierender Rand, Kinobalken, Vorhang und Glassprung. Beim Glassprung entsteht ein Rissmuster ohne Zerlegung des Kartenbilds. |
| Medien | Lokale Bilder und stumm abgespielte Videos. Mehrere Pfade oder ein Ordner ergeben eine Diashow mit bis zu 40 Einträgen. Ton kann separat gewählt werden. |
| Kamera und Filter | Drehung, Herzschlag, Nachtsicht und Frostrand. Gemeinsame Effekte wie Erschütterung, Farbimpuls und Sepia verwenden die zentrale Filterliste. Filter wirken auf die Karte. Präsentationen erscheinen über der Oberfläche. |
| Aufstieg und Beispiele | Animierter Schriftzug mit Perspektive und Partikeln als 2D-Variante. Acht lokal abspielbare Beispiele und ein konfigurierbares Live-Fenster. Kein echtes 3D-HUD. |

## Drei Spielproben

1. **Fluss am Hafen**. Unter Flächen und Wasser die Wasseroberfläche einschalten. Ein langes Vieleck entlang der Ufer ziehen. Strömung und „Erstem Wasserpolygon folgen“ aktivieren. Die Richtung längs des Flusses einstellen. Bei engen Kurven den Flusslauf von der Quelle zur Mündung ziehen. Fische unter Tiere einschalten und Wasserlicht sparsam dosieren.
2. **Gewitter auf einem Schiff**. Gewitter einschalten. Die Schiffskachel markieren und im Live-Fenster Kachel bewegen, Kippen und niedrige Stärke wählen. Beim Aufprall Erdbeben für eine Sekunde starten. Mit Live-Stopp beendet sich die Bewegung, das Wetter bleibt.
3. **Rückblende**. Im Live-Fenster zuerst das Beispiel Rückblende lokal prüfen. Schwarzweiß für 30 Sekunden starten. Anschließend Kinobalken und einen kurzen Titel hinzufügen. Für spätere Szenen jede gewünschte Aktion als eigenes Live-Makro sichern.

## Vor dem Abschalten anderer Module

In einer Kopie der Welt testen. Alte Makros, Region-Behaviors und gespeicherte Effekte werden nicht automatisch konvertiert. Besonders zwei getrennte Clients, verdeckte Tokens, Sichtwechsel, Kachelbewegung, Szenenwechsel, Filterrückkehr und Fensterbreiten mit dem verwendeten UI-Theme prüfen. Bildschirmbewegung und Blitzlicht vorab mit der Gruppe abstimmen.

## Öffentliche Referenzen

- [Gambit’s FXMaster](https://foundryvtt.com/packages/fxmaster/)
- [Gambit’s FXMaster+](https://foundryvtt.com/packages/fxmaster-plus)
- [Wasserverfahren des Entwicklers](https://www.reddit.com/r/FoundryVTT/comments/1s8rwx6/gambits_fxmaster_march_release_water_system/)
- [FX Bus](https://foundryvtt.com/packages/fxbus)
- [Canvas FX](https://foundryvtt.com/packages/canvas-fx)
