# FIMA – Facility Information Management Assistant

En klickbar forskningsprototyp för att utforska hur befintlig byggnadsinformation kan göras tillgänglig: fastighetskarta → byggnad → rum → dokument. Rumsinformation och kontaktuppgifter är fiktiva. Fliken Sök & team visar en fiktiv Teams-liknande exempelkonversation; exempelmeddelanden skickas inte och finns endast kvar under besöket. Länken Öppna Teams öppnar Microsoft Teams separat utan förvald mottagare. Ritningsarkivet innehåller tre PDF-filer från web-gis som kan öppnas; de har ingen verifierad koppling till de fiktiva rummen. Övriga dokument visar fiktiv exempelmetadata. Ingen AI-tolkning utförs.

## Starta lokalt

Applikationen är en statisk webbplats utan byggsteg eller API-nycklar. Starta en lokal webbserver från projektmappen:

```sh
python3 -m http.server 8000
```

Öppna sedan `http://localhost:8000`. 3D-kartan använder ArcGIS JavaScript SDK, OpenStreetMap och ArcGIS höjddata och kräver internetanslutning. Google Fonts används om tillgängligt; systemtypsnitt används annars. Dra i kartan eller modellen för att rotera och använd scrollhjulet eller knapparna för zoom. Klicka på en byggnad eller ett rum; rum kan också väljas med knapparna bredvid modellen.

## Publicera med GitHub Pages

1. Pusha utvecklingsgrenen och granska ändringarna innan de slås samman med önskad publiceringsgren.
2. Öppna repositoryts **Settings → Pages**, välj **Deploy from a branch** och välj grenen och mappen `/ (root)`.
3. Öppna adressen som GitHub Pages visar. Relativa resurssökvägar och hashbaserad navigering fungerar även under repositoryts undermapp.

Publicering är inte aktiverad automatiskt. Ingen autentisering eller backend behövs.

## Struktur och framtida integration

- `index.html`: sidans grundstruktur och dokumentdialog.
- `style.css`: gränssnitt och responsiv layout.
- `gis.js` och `data/`: 3D-karta och byggnadsgeometrier från web-gis.
- `app.js`: fiktiva rums- och dokumentdata, vyer, navigation och den förenklade Canvas-baserade 3D-visualiseringen.

Datastrukturen är avsiktligt enkel och kan senare ersättas med ett separat datalager/API för exempelvis dokumentlagring, RDF/kunskapsgraf eller verifierad extraktion. Modellen är en schematisk visualisering och inte en IFC- eller BIM-modell. Kartan återanvänder ArcGIS SceneView och Öxnehaga-byggnadsgeometrier från användarens web-gis-projekt. Val av en verklig byggnadsgeometri öppnar endast ett fiktivt exempel; ingen faktisk koppling finns mellan kartans byggnad och Solgläntans rum eller dokument.
