const lessons=[
 ["cloud-rain","Regen ausprobieren","Öffne Partikeleffekte und schalte Regen mit dem Ein/Aus-Symbol ein. Orange bedeutet aktiv. Klicke auf das Bild, um Dichte, Richtung und Größe einzustellen. Schalte zusätzlich Nebel ein. Beide Effekte laufen gleichzeitig und haben eigene Regler. Unter Tiere kannst du bei Vögeln, Adlern und Fischen eine einzelne Art oder eine Mischung auswählen."],
 ["water","Wasser nachzeichnen","Öffne Flächen und Wasser und analysiere die Karte. Wähle Wasser malen für fehlende Flussstücke oder Dach malen für fehlende Dachflächen. Klicke auf Fertig und aktiviere die Wasseroberfläche. Für Strömung ziehst du den Flusslauf flussabwärts."],
 ["house","Gebäudeschatten setzen","Öffne Licht → Objektschatten. Klicke auf „Karte analysieren“. Die Analyse sucht Dachflächen aller Farben anhand ihrer Form und Kanten. Prüfe die farbigen Flächen. Ergänze fehlende Dächer mit dem Pinsel. Stelle Richtung, Länge und Stärke ein."],
 ["draw-polygon","Eine Fläche begrenzen","Öffne beim Effekt „Bereich festlegen“. Ziehe einen Kreis oder zeichne unter Bereiche ein Vieleck. Grün schließt ein, Rot spart aus. Ein weicher Rand lässt den Effekt auslaufen. Für Lava kannst du so einen Lavasee einzeichnen."],
 ["circle-user","Einen Token vergiften","Markiere einen Token oder wähle ihn im Fenster Token-Effekte. Klicke auf Vergiftet und wähle mit + weitere Effekte. „Vorschau“ zeigt die Kombination nur dir. Der Schalter im Detailbereich speichert oder entfernt den einzelnen Effekt an der Auswahl. Mit Makro speicherst du die Kombination."],
 ["link","Zustände verknüpfen","Unter Token-Effekte → Automatik wählst du Ergänzen oder Ersetzen. Ergänze bekannte IDs, prüfe die Zuordnungen und speichere. Die Regeln des Systems bleiben aktiv. Optische Tarnung allein macht einen Token nicht unsichtbar."],
 ["lightbulb","Sonne und Nacht","Öffne bei Sonnenstrahlen die Lichtform und wähle Sonnenkugel. Setze den Mittelpunkt auf der Karte. Mit Orbit kreist die Kugel. Für Sterne ab der Dämmerung wähle Tageszeit → Nur nachts und stelle etwa 60 % Szenendunkelheit ein."],
 ["filter","Filter kombinieren","Unterwasser verändert das gesamte Bild. Kombiniere den Filter mit Blasen aus den Partikeleffekten. Übernimm den Filter im eigenen Fenster und die Partikel im Hauptfenster."],
 ["layer-group","Tiefe erzeugen","Schalte mehrere Effekte ein. Öffne Ebenen verwalten und lege Ratten nach unten, Laub in die Mitte und Vögel nach oben. Innerhalb einer Ebene liegen höhere Werte weiter vorn."],
 ["clapperboard","Live-Effekte abspielen","Wähle Tokens oder Kacheln, dann Aktion und Dauer. Für einen Strahl markiere zwei Tokens. Probiere ihn lokal aus. Mit Live-Effekte stoppen beendest du laufende Aktionen."],
 ["gauge-high","Leistung anpassen","Bei ruckelnder Bewegung öffne Leistung und wähle ein sparsameres Profil. Prüfe die Bildrate. Das Profil gilt nur für deinen Rechner."],
 ["floppy-disk","Szene wiederverwenden","Szenenmakro speichern hält die aktuelle Kombination aus Szeneneffekten und Filtern fest. Schließe offene Vorschauen, bevor du das Makro in derselben Szene startest. Für Token-Effekte gibt es ein eigenes Makro."],
 ["trash-can","Aufräumen","Partikel entfernen schaltet nach Bestätigung Wetter, Partikel, Tiere und Wasseroberfläche ab. Token-Effekte entfernst du separat am ausgewählten Token. Verwerfen schließt den ungespeicherten Entwurf."]
];
const summaries=[
 "Vorschau starten und Wetter kombinieren.",
 "Flüsse ergänzen und falsche Wasserflächen löschen.",
 "Dächer erkennen und den Schattenwurf prüfen.",
 "Kreise, Vielecke und weiche Ränder zeichnen.",
 "Effekte auf einen oder mehrere Tokens legen.",
 "Effekte mit dem Spielsystem verbinden.",
 "Eine Lichtquelle platzieren oder zeitlich steuern.",
 "Die ganze Szene unter Wasser setzen.",
 "Die Reihenfolge aktiver Effekte ändern.",
 "Schnellaktionen auslösen und Ziele prüfen.",
 "Die Bildrate auf deinem Rechner verbessern.",
 "Eine Kombination als Makro speichern.",
 "Effekte stoppen oder aus der Szene entfernen."
];
lessons.unshift(["hurricane","Wolkensturm erzeugen","Öffne Partikeleffekte → Wolken und klicke auf Wolkensturm. Wähle die Drehrichtung, setze den Mittelpunkt auf der Karte und stelle die Radien ein. Bei 12 % innen und 35 % außen bleibt die Mitte frei. Tempo regelt die Drehung, Dichte die Anzahl der Wolken. Wähle Sandsturm für eine rotierende Wand aus Staub und Körnern. Standardbewegung stellt ruhige Wolken wieder her."]);
summaries.unshift("Ein freies Auge mit kreisenden Wolken gestalten.");
export const tutorial='<div class="afx-intro"><strong>Dein erster Effekt</strong> Öffne links das Wettersymbol. Klicke auf eine Karte für die Anleitung. Du kannst Einstellungen lokal prüfen und anschließend für alle übernehmen.</div><div class="afx-lessons">'+lessons.map(([icon,title,text],i)=>`<details><summary><i class="fa-solid fa-${icon}"></i><span><strong>${title}</strong><small>${summaries[i]}</small></span></summary><p>${text}</p></details>`).join("")+'</div>';
