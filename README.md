# FIMAX – Fastighetsinformation

Klickbar svensk prototyp för förvaltare. Startsidan visar 3D-kartan med Öxnebacka äldreboende i Öxnehaga, Jönköping. Välj **Öppna 3D-modell** för att utforska Hus H som separat IFC-exempel.

## Starta

Kör `python3 -m http.server 8000` i projektmappen. Öppna [FIMAX](http://localhost:8000) i webbläsaren. I Windows går det även att använda `py -m http.server 8000`. Den lokala kartan och dokumenten kräver inga API-nycklar. ArcGIS är en separat valbar vy som kräver internet.

## Prova

1. Öppna **Fastigheter**. Sök på ett namn eller ID, exempelvis 173. Klicka på en byggnad för att välja den. Dra för att panorera. Använd skrollhjulet för att zooma och skift + dra för att rotera.
2. Öppna **Byggnad** eller välj **Öppna 3D-modell** från kartan. Välj Plan 1 eller Plan 2 i Hus H. Klicka på en box för att läsa rummets IFC-egenskaper. Klicka på en sida för att se längd, höjd och area. Välj **Isolera rum**, dra för att rotera och välj en annan sida. Växla mellan 2D och 3D. Välj **Till rumslistan** eller tryck Esc.
3. Välj **Visa rumsurval i arkivet**. Öppna IFC-raden och gå tillbaka till samma rum med **Öppna i Utforska byggnaden**.
4. Välj **Dokument och Ritningar** och sök på Kolla för att granska de tre separata relationshandlingarna.
5. Sök på JPET i arkivet. Exempelfilen är dokument 7.1, administrativa föreskrifter för BIM-konsultation i projekt TC26_00X. Den saknar koppling till Hus H.
6. Välj **Guide** i sidhuvudet. Spelaren visar 21 avsnitt från [NCC Field](https://guides.ncc.com/5634.guide). Filmerna spelas från den externa källan och kräver internet. FIMAX är en fristående prototyp.

## Källor och avgränsning

- Öxnehagas 1 693 byggnadspolygoner, lokala objekt-ID:n, höjder och areor kommer från projektets Main_byggnad.geojson. Markarean avser polygonens yta. Den lokala kartans vägar och träd är skisser inom ett utsnitt kring Öxnebacka. Använd inte vyn för mätning eller vägvisning.
- Alla kartval öppnar samma demonstration. Ingen verifierad rumskoppling till kartan finns. Hus H är ett separat exempel från IFC-filen.
- Ritningsarkivets tre befintliga PDF-filer hör till Kolla Parkstad 3:71, hus 1. Uppgifter från deras ritningshuvuden är inlagda manuellt. Filerna saknar koppling till exempelrummen.
- Sök & team visar förvaltare och konversation för den fiktiva byggnaden. Meddelanden sparas endast under besöket. Inget skickas till Teams.
- ArcGIS laddar externa karttjänster efter aktivt val. Ingen AI-tolkning, driftanslutning, SharePoint eller GraphDB används.

## Hus H

Webbläsaren läser `data/ifc/FIMAX_Hus_H.ifc`. Sex lägenheter (IfcSpace COMPLEX) innehåller 34 rum (IfcSpace ELEMENT). Plan 1 har 16 rum och plan 2 har 18. Planens nivåer är 0 och 2 920 mm. Välj ett plan i taget i 2D eller 3D. Rumsurvalet i arkivet använder IFC GlobalId.

De 258 gränserna är IfcBuildingElementProxy med egna GlobalId. Av dessa är 201 tolkade väggytor och 57 virtuella gränser eller öppningar. Välj även skymda ytor i rummets lista. Geometrin är preliminär. Modellarea kommer från GeometryArea_m2 och ritningsarea från DeclaredArea_m2 om den finns.

## Utveckling

Webbappen läser dokumentregistret i `data/demo/rooms.jsonld` och kunskapsgrafen i `data/hus-h/graph.jsonld`. Hus H är den enda byggnadsmodellen.

Kör `python3 scripts/check.py` och `node --test scripts/*.mjs` för att kontrollera materialet. Återskapa dokumentregistret med `python3 scripts/demo.py`.

## Dokument och Ritningar

Varje fil har ett eget ID i JSON-LD. Rummens källhänvisningar gör att en handling visas en gång i listan även om flera rum använder den. Handlingar utan rumskoppling finns kvar i arkivet. Använd filtret **Utan rumskoppling** för att hitta dem.

Sök med flera ord i valfri ordning och kombinera med projekt, rum, disciplin och filtyp. Kolumnrubrikerna styr sorteringen. Välj ett filnamn för att se fullständig beskrivning, filplats och tillhörande rum. Listan visar högst 50 rader per sida.

Kör `node --test scripts/*.mjs` med Node 24 för att testa sökning, sortering och sidindelning med 1 000 tillfälliga dokument. Testet lägger inte till filer i arkivet.

## Ritningsunderlag för Hus H

Öppna **Byggnad → Ritning** för att läsa A306-13 med valt plan i fokus. Byt mellan de två planutsnitten och hela bladet. Zooma med mushjulet eller knapparna och dra för att panorera. **Öppna PDF** visar originalet.

**Dokument och Ritningar (13)** öppnar `#ritningar/hus-h` med projekt Hus H, filtyp PDF och sökordet Relationshandling. Modellen refererar med dc:references till 13 relationshandlingar från Lerhagen II, fem från arkitekt och åtta från konstruktör. A303-06 och A306-13 visas också för varje rum via respektive plan. Det anger gemensamt plan och innebär ingen verifierad koppling mellan ritningsobjekt och enskilda IFC-objekt. Flera handlingar gäller hela projektet.

Uppgifter om innehåll, ritningsnummer, skala och datum kommer från ritningshuvudena. K-handlingarnas datum 060404 har tolkats som 2006-04-04. K33-04-009G.pdf har ritningsnummer K33-04-009 och tomt revisionsfält. Filnamnen är oförändrade. Sökning gäller metadata. Förhandsvisningarna är automatiskt orienterade bilder av bladen. Kör `python3 scripts/lerhagen.py` med PyMuPDF och Pillow för att återskapa dem och uppdatera referenserna från originalen i data/lerhagen.

## Kunskapsgraf för Hus H

Välj ett rum, en sidoyta eller en fiktiv komponent i rumspanelen. Rummets fyra typrumsavsnitt, husets gemensamma byggbeskrivning, IFC-modellen och de två planritningarna ingår i rumsurvalet. Övriga elva referenser visas separat. Siffran 13 gäller hela samlingen originalritningar. Boxarnas fyllning har 70 procent opacitet.

[Grafen](data/hus-h/graph.jsonld) använder BOT för byggnad, plan, zoner, rum och komponenter. [Ontologin](data/hus-h/ontology.ttl) definierar FIMAX:s tillägg. Varje rum kopplas via IFC GlobalId till en resurs med sidreferenser. Komponenterna är fiktiva och har lokala ID:n. Väggtexterna gäller rummets ytskikt. Varje sidoyta har ett eget GlobalId i IFC-filen.

Kör `python3 scripts/hus.py` med Node 24 och PyMuPDF för att läsa de fem fiktiva PDF-handlingarna för Hus H, revision 00, och uppdatera grafen. PDF-filerna förblir oförändrade. Skriptet kontrollerar rummen och sidoytorna mot FIMAX_Rum.csv och FIMAX_Vaggytor.csv. TR-01 till TR-05 gäller för 30 rum. De fyra klädkamrarna saknar eget typrum. TR-06 Förråd visas därför som ett förslag med provisionalType=true. Badrummen har höjden 2 400 mm och övriga rum 2 700 mm.

## Fokusvy

Välj ett rum, en lägenhet, en rumsyta eller en komponent i Hus H och klicka på **Öppna fokusvy**. **Visa i modellen** återgår till det valda objektet i samma flik. Länken till fokusvyn kan delas.

Rummet visar fem beskrivningar, två planritningar och IFC-modellen. Komponenter och luftflöden visar sitt källavsnitt. Tolkade väggytor visar rumsbeskrivning och IFC, virtuella gränser endast IFC. Tekniska exempel från PDF är fiktiva.

## Badrum i Hus H

Välj ett badrum och **Isolera rum · visa inredning**, eller välj en VS-komponent direkt i sidopanelen. Klicka på WC, tvättställ eller duscharmatur för att följa kopplingen till VS-H-001, TR-04, sida 3. Placeringen är tolkad från A306-13. Ifö Sign är ett exempel. Mått, produktval och geometri är schematiska. Objekten finns i webbvisaren och JSON-LD-grafen. Originalfilen i IFC är oförändrad.

I fokusvyn visas rummet eller lägenheten i en egen interaktiv 3D-vy. Klicka på en yta eller en modellerad komponent för att byta objekt. Använd **Isolera komponent** för att visa enbart vald WC, duscharmatur eller valt tvättställ. **Visa i rummet** återställer sammanhanget. Komponenter utan egen geometri visas med sitt rum.
