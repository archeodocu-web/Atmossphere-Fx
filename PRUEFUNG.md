# Prüfstand 0.17.0

Die Tests verwendeten JavaScript, eine echte Canvas-2D-Rasterung und simulierte Foundry- und PIXI-Schnittstellen. Sie prüfen die Maskenberechnung vor der Ausgabe auf der Grafikkarte.

- Für jede der 51 Effektkarten wurden zwei freigegebene Inseln und eine ausgesparte Stelle simuliert. Die Prüfung kontrollierte vier Punkte pro Maske, darunter einen teilweise transparenten Rand.
- Ein gemeinsamer Sperrbereich wurde mit einem Wetterkreis und einer Regenmaske kombiniert. Beim Umschalten auf Schnee blieb nur die gemeinsame Einschränkung bestehen.
- Pinseltests umfassten Freigabe, Sperre als ersten Strich, Radieren, Rückgängig, Wiederholen, Umkehren, Leeren, Abbrechen, Dacherkennung aus einer vorgegebenen Materialmaske und Übernahme.
- Die gespeicherten Markierungen aus dem Format 0.16.0 wurden geladen, umgerechnet und erneut als JSON eingelesen.
- Alle 51 Menükarten wurden auf vorhandene Bedienelemente geprüft und die Auswahl mit einer simulierten Dokumentstruktur durchgespielt.

Die Tests liefen erfolgreich. Die Prüfung umfasst keine laufende Foundry-Installation, keine echte WebGL-Ausgabe, keine Bildkontrolle im Browser und keinen Mehrspielerbetrieb. Die separate HTML-Vorschau demonstriert die Menüstruktur und die Arbeit mit dem Pinsel. Sie simuliert keine Foundry-Sitzung.

## Kurzer Test in einer Foundry-Szene

1. Regen aktivieren. Mit Freigeben zwei getrennte Felder aufmalen und mit Sperren eine Lücke in eines davon zeichnen. Die Übergänge bei 0 % und 50 % vergleichen.
2. Unter Bereiche eine gemeinsame Sperre über einen Teil der Karte legen und auf Schneefall umschalten. Die gemeinsame Sperre bleibt bestehen. Der nur für Regen gemalte Bereich wird ignoriert.
3. Zwei Dächer über die Analyse markieren und bei Feuer auswählen. Einen separaten Bereich für die Schneedecke malen und einen weiteren Strich abbrechen.
4. Für alle übernehmen, die Szene erneut öffnen und das Ergebnis mit einer Spieleransicht vergleichen.
