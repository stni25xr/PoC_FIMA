# FIMA – Fastighetsinformation

Klickbar svensk prototyp för förvaltare. Startsidan visar 3D-kartan med Öxnebacka äldreboende i Öxnehaga, Jönköping. Välj **Öppna 3D-modell** för att utforska Hus H som separat IFC-exempel.

## Starta

Kör `python3 -m http.server 8000` i projektmappen. Öppna [FIMA](http://localhost:8000) i webbläsaren. I Windows går det även att använda `py -m http.server 8000`. Den lokala kartan och dokumenten kräver inga API-nycklar. ArcGIS är en separat valbar vy som kräver internet.

## Prova

1. Öppna **Fastigheter**. Sök på ett namn eller ID, exempelvis 173. Klicka på en byggnad för att välja den. Dra för att panorera. Använd skrollhjulet för att zooma och skift + dra för att rotera.
2. Öppna **Byggnad** eller välj **Öppna 3D-modell** från kartan. Hus H öppnas på sitt enda plan. Klicka på en box för att läsa rummets IFC-egenskaper. Klicka på en sida för att se längd, höjd och area. Välj **Isolera rum**, dra för att rotera och välj en annan sida. Växla mellan 2D och 3D. Välj **Till rumslistan** eller tryck Esc.
3. Välj **Visa rumsurval i arkivet**. Öppna IFC-raden och gå tillbaka till samma rum med **Öppna i Utforska byggnaden**. För att prova exempel med andra dokumenttyper, öppna **Solgläntan · demo** från rumslistan och välj plan och rum.
4. Välj **Dokument och Ritningar** och sök på Kolla för att granska de tre separata relationshandlingarna.
5. Öppna **Byggbeskrivning** i Solgläntans byggnadsvy eller sök på JPET i arkivet. Exempelfilen är dokument 7.1, administrativa föreskrifter för BIM-konsultation i projekt TC26_00X. Den är skild från rumsuppgifterna för Solgläntan.
6. Välj **Guide** i sidhuvudet. Spelaren visar 21 avsnitt från [NCC Field](https://guides.ncc.com/5634.guide). Filmerna spelas från den externa källan och kräver internet. FIMA är en fristående prototyp.

## Källor och avgränsning

- Öxnehagas 1 693 byggnadspolygoner, lokala objekt-ID:n, höjder och areor kommer från projektets Main_byggnad.geojson. Markarean avser polygonens yta. Den lokala kartans vägar och träd är skisser inom ett utsnitt kring Öxnebacka. Använd inte vyn för mätning eller vägvisning.
- Alla kartval öppnar samma demonstration. Ingen verifierad rumskoppling till kartan finns. Solgläntans rum och dokument är fiktiva. Hus H är ett separat exempel från IFC-filen.
- Ritningsarkivets tre befintliga PDF-filer hör till Kolla Parkstad 3:71, hus 1. Uppgifter från deras ritningshuvuden är inlagda manuellt. Filerna saknar koppling till exempelrummen.
- Sök & team visar förvaltare och konversation för den fiktiva byggnaden. Meddelanden sparas endast under besöket. Inget skickas till Teams.
- ArcGIS laddar externa karttjänster efter aktivt val. Ingen AI-tolkning, driftanslutning, SharePoint eller GraphDB används.

## Hus H

Webbläsaren läser originalfilen data/ifc/Hus_H_Spatial_Draft.ifc. Läsaren stöder den här filens IFC4-profiler med vertikal extrudering, meter och identitetsplaceringar. Den läser objektreferenser från slutet av relationsposterna eftersom utkastet saknar ett fält i vissa relationer. Filen ändras inte. De 15 IfcSpace-objekten kopplas till tre IfcSpatialZone-objekt. Rumsfiltret bygger på GlobalId och referensen till IFC-filen när sidan laddas.

Modellen saknar IfcWall. Sidoytorna följer rumsprofilerna. Sidans bruttoarea är kantlängden gånger boxens höjd. Modellarea kommer från JKPK_Geometric och ritningsarea från DrawingArea_m2 när värdet finns. Geometrin är preliminär och behöver verifieras mot originalunderlag.

## Utveckling

Webbappen läser data/demo/rooms.jsonld som en lokal graf. BOT beskriver byggnad, våning och rum. Varje rum pekar med dc:source på sina dokument. linked.js följer dessa länkar. Sex kända luckor visas som saknade uppgifter. Dokumenten är framtagna från samma testdata som grafen och kan inte användas för att mäta kvaliteten på automatisk extraktion.

Kör `python3 scripts/check.py` för kontroll av geometrier, relationer och dokument. För att återskapa enbart testmaterialet kan du köra `python3 scripts/demo.py` med reportlab, python-docx och openpyxl installerade. Det skriver över filerna i data/demo. Originalritningarna i data/ritningar lämnas orörda.

## Dokument och Ritningar

Varje fil har ett eget ID i JSON-LD. Rummens källhänvisningar gör att en handling visas en gång i listan även om flera rum använder den. Handlingar utan rumskoppling finns kvar i arkivet. Använd filtret **Utan rumskoppling** för att hitta dem.

Sök med flera ord i valfri ordning och kombinera med projekt, rum, disciplin och filtyp. Kolumnrubrikerna styr sorteringen. Välj ett filnamn för att se fullständig beskrivning, filplats och tillhörande rum. Listan visar högst 50 rader per sida.

Kör `node --test scripts/*.mjs` med Node 24 för att testa sökning, sortering och sidindelning med 1 000 tillfälliga dokument. Testet lägger inte till filer i arkivet.

## Ritningsunderlag för Hus H

Öppna **Byggnad → Ritning** för att läsa A306-13 med Plan 1 i fokus. Byt mellan de två planutsnitten och hela bladet. Zooma med mushjulet eller knapparna och dra för att panorera. **Öppna PDF** visar originalet. Plan 2 finns på ritningarna. IFC-utkastet innehåller enbart Plan 1.

**Dokument och Ritningar (13)** öppnar `#ritningar/hus-h` med projekt Hus H, filtyp PDF och sökordet Relationshandling. Modellen refererar med dc:references till 13 relationshandlingar från Lerhagen II, fem från arkitekt och åtta från konstruktör. A303-06 och A306-13 visas också för varje rum via Plan 1. Det anger gemensamt plan och innebär ingen verifierad koppling mellan ritningsobjekt och enskilda IFC-objekt. Flera handlingar gäller hela projektet.

Uppgifter om innehåll, ritningsnummer, skala och datum kommer från ritningshuvudena. K-handlingarnas datum 060404 har tolkats som 2006-04-04. K33-04-009G.pdf har ritningsnummer K33-04-009 och tomt revisionsfält. Filnamnen är oförändrade. Sökning gäller metadata. Förhandsvisningarna är automatiskt orienterade bilder av bladen. Kör `python3 scripts/lerhagen.py` med PyMuPDF och Pillow för att återskapa dem och uppdatera referenserna från originalen i data/lerhagen.

## Kunskapsgraf för Hus H

Välj ett rum, en sidoyta eller en fiktiv komponent i rumspanelen. Rummets fyra typrumsavsnitt, husets gemensamma byggbeskrivning, IFC-modellen och de två planritningarna ingår i rumsurvalet. Övriga elva referenser visas separat. Siffran 13 gäller hela samlingen originalritningar. Boxarnas fyllning har 70 procent opacitet.

[Grafen](data/hus-h/graph.jsonld) använder BOT för byggnad, plan, zoner, rum och komponenter. [Ontologin](data/hus-h/ontology.ttl) definierar FIMA:s tillägg. Varje rum kopplas via IFC GlobalId till en resurs med sidreferenser. Komponenterna är fiktiva och har lokala ID:n. Väggtexterna gäller rummets ytskikt. Sidoytorna är härledda ur profilen och saknar egna IFC-väggobjekt.

Kör `python3 scripts/hus.py` med Node 24 och PyMuPDF för att läsa de fem fiktiva PDF-handlingarna för Hus H, revision 00, och uppdatera grafen. PDF-filerna förblir oförändrade. TR-01 till TR-05 täcker de 15 modellerade rummen på plan 1. Handlingarna omfattar även plan 2. IFC-modellen anger 2 400 mm för alla rum. Typrumsbeskrivningen anger 2 400 mm för badrum och 2 700 mm för övriga rum. Avvikelser visas i rumspanelen.
