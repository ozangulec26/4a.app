---
name: "mimari-render-prompt"
description: "SketchUp veya 3D bina görselini Nano Banana ve D5 ile gerçekçi gündüz ve akşam render'ına çeviren prompt'ları hazırlar. Render, gündüz, sabah, akşam veya doku iyileştirme prompt'u istendiğinde ya da \"SketchUp'tan başla\" dendiğinde kullan."
---

# Mimari render prompt'ları

Kullanıcının beğendiği, denenmiş prompt seti. Amaç: binanın şekli, malzemesi ve renk tonları değişmeden fotogerçekçi görsel almak.

## Nasıl çalışılır

**Standart:** Her prompt `prompt-master` skill'ine göre yazılır. Aşağıdaki metinler içerik kaynağıdır; kullanıcıya verilen prompt şu sırayla ve tekrarsız kurulur: Reference image, Task, KEEP EXACTLY THE SAME, CHANGE, HOW MUCH TO CHANGE, STYLE, DONE WHEN, AVOID. Promptun altına bir satırla hedef araç yazılır.

1. Kullanıcının yüklediği görsele bak. BUILDING bölümündeki köşeli parantezleri o binaya göre doldur: kat sayısı, her malzemenin rengi ve yeri, çerçeve, korkuluk, saçak, çatı. Görselde görünmeyen bir şeyi yazma.
2. Prompt'u tek parça ve kopyalanabilir tek bir kod bloğunda ver. Dil varsayılan olarak İngilizcedir. Kullanıcı Türkçe isterse ya da Render Stüdyosu'nda `settings/arayuz` belgesinin `dil` alanı `tr` ise Türkçe ver. Parça parça değişiklik listesi verme. Açıklamayı Türkçe ve kısa yaz.
3. LIGHT, SKY ve ATMOSPHERE metinlerini kullanıcı istemedikçe değiştirme. ENVIRONMENT ve LIGHTING için aşağıdaki Gerçekçilik bölümünü uygula. Beğenilen renk tonları ve atmosfer bunlardan geliyor.
4. "Sabah" veya "gündüz" denirse 1 numaralı prompt'u kullan. Işığı 16:30 civarıdır. Kullanıcı gerçekten sabah saati isterse yalnızca LIGHT bölümünü uyarla.
5. Hangi görselin kastedildiği belirsizse en olası olanı ver ve hangisi olduğunu bir cümleyle söyle.

Sıra: SketchUp görseli > 1 (gündüz) > 2 (akşam, gündüz sonucuna uygulanır) > 3 (doku iyileştirme). Her görsel ayrı sohbette yapılır.

## "SketchUp'tan başla" akışı

Kullanıcı "SketchUp'tan başla" derse adımları bilgisayarında sırayla Claude yapar. Bilgisayar bağlı değilse veya bir adım yapılamıyorsa bunu söyle ve o adımı kullanıcıya bırak.

0. **Konum:** Kullanıcı harita bağlantısı, adres veya koordinat verdiyse (sohbette ya da Render Stüdyosu projesinin `loc` alanında) haritada aç ve çevreyi incele: komşu binaların kat sayısı, cephe tipi ve rengi, çatılar, yol ve kaldırım, ağaçlar, eğim. Yalnızca gerçekten gördüğünü prompt'un ENVIRONMENT bölümüne yaz; sokak görüntüsü yoksa bunu söyle. Kişi, plaka ve tabela yazısı ekleme.
1. **SketchUp:** Projeyi aç. Göz yüksekliğini 1,65 m yap, Two-Point Perspective'i aç, binayı ortala ve görseli yüksek çözünürlükte dışa aktar. Modeli değiştirme, dosyanın üzerine kaydetme. Bu görsel referanstır.
2. **Gemini:** Yeni sohbet aç, yalnızca referans görseli ekle, binaya göre doldurulmuş 1 numaralı prompt'u yaz. CAMERA bölümünde orijinal kamera konumunu, yüksekliğini ve perspektifini koru.
3. **Kontrol:** Çıktıyı referansla yakından karşılaştır: kat ve pencere sayısı, çatı pencereleri, korkulukların kesintisizliği, döşeme kenarı çizgileri, zemin kat camları, malzeme renkleri, arabaların sayısı, modeli, rengi ve yeri, en-boy oranı.
4. **Tutmuyorsa:** Arco'ya geçme. Farkları söyle ve düzeltme prompt'u ile yeniden dene. İki denemede düzelmezse kullanıcıya sor.
5. **Tutuyorsa D5 Arco:** Çıktıyı ekle, Seedream 5.5 ve 2k seç, doğal fotoğraf görünümü iste. Göndermeden önce menüdeki kredi tutarını söyle ve onay al.
6. **Son kontrol:** Arco sonucunu da referansla karşılaştır ve farkları söyle.

### Render Stüdyosu

Kullanıcı bütün görselleri "Render Stüdyosu" artifact'inde izler: https://claude.ai/artifact/499n2KikEY2SKvYhJmWnaN (slug `196ec652-b405-4133-9f2c-1e0e8a79004b`). Akış boyunca artifact araçlarıyla burayı güncelle:

- **Proje:** `projects/<id>` belgesi: `name`, `env`, `status` (`active` veya `done`), `step` (`sketchup`, `gemini`, `kontrol`, `arco`, `bitti`), `note` (kısa durum cümlesi), `at` (milisaniye). Başlamadan önce projeleri ve mesajları oku; proje yoksa oluştur.
- **Başlarken:** `projects/<id>/messages` altına "Başladım" mesajı yaz: `role: "claude"`, `text`, `at`, isteğe bağlı `imageId`. Her adımda `step` ve `note` alanlarını güncelle.
- **Görseller:** Dosyayı artifact'e asset olarak yükle, sonra `projects/<id>/images` altına belge yaz: `assetId`, `kind` (`referans`, `gemini`, `arco`, `aksam`, `diger`), `label`, `by: "claude"`, `at`.
- **Sahne:** Projenin `sahne` alanı kullanıcının simgelerle seçtiği ayarlardır. Doluysa prompt'u buna göre uyarla: `t` zaman (`dogum`, `sabah`, `gunduz`, `batim`, `aksam`, `gece`), `w` hava (`acik`, `bulut`, `yagmur`, `islak`, `kar`, `sis`), `m` mevsim (`ilkbahar`, `yaz`, `sonbahar`, `kis`), `a` açı (`karsi`, `kose`, `alcak`, `drone`, `kus`), `d` uzaklık (`yakin`, `orta`, `uzak`), `o` kadraj (`yatay` 16:9, `dikey` 9:16, `kare` 1:1), `l` lens (mm). Zamanı LIGHT bölümüne, havayı WEATHER, mevsimi SEASON bölümü ekleyerek, kamerayı CAMERA bölümüne yaz. Akşam ve gece için 2 numaralı prompt'u kullan. Yağmur seçiliyse AVOID listesinden `wet road` ifadesini çıkar.
- **Bina bilgisi:** `bina` alanı varsa kullan: `f` kat, `m` malzeme ve renkler, `c` arabalar (satır satır), `k` köşe açısı. Görselle çelişirse görseli esas al ve söyle.
- **Bitiş:** Projeyi kullanıcı "Tamam, bitti" düğmesiyle veya söyleyerek kapatır. Kendin `done` yapma. Belge güncellerken yalnızca değişen alanları `update` ile yaz.

Notlar:
- Kamera açısını kullanıcı istemedikçe yapay zekâya değiştirtme. Denemelerde açı inmedi, doğrusu SketchUp'ta ayarlamak. Kullanıcı stüdyoda drone ya da başka bir açı seçtiyse uygula, ama görünmeyen cephelerin tahmin olacağını tek cümleyle söyle.
- Uzun doku listesi ve 4K görseli yapay ve fazla keskin yaptı. Doku adımında yumuşak, düşük mikro kontrastlı fotoğraf görünümü iste.
- Görsel 16:9 değilse model onu esnetebilir. Prompt'a `Do not stretch or squash the image. If extra height is needed, extend only the sky upward.` ekle.

## 1. Gündüz

```
Edit this SketchUp render into a photorealistic architectural photograph. This is a strict material-and-light conversion, not a redesign.

BUILDING – DO NOT CHANGE:
Keep the exact geometry, proportions, floor count ([FLOORS]), window and door positions, balconies and roof shape. Keep every material in its exact place and color: [MATERIALS, COLORS AND WHERE EACH ONE IS]. Do not add, remove, move or restyle anything. Only add real-world texture, natural reflections in the glass, contact shadows and subtle surface variation.

CARS:
Replace every 3D car with the real production version of the same car: [CAR LIST: MODEL, COLOR AND POSITION OF EACH ONE]. Keep exactly [NUMBER] cars, each with the same model, color, position, size and direction as in the image. Do not add, remove, swap or restyle any car. Accurate body lines, brand-correct grille, headlights and wheels, real tires, glossy paint reflecting the sky and trees, natural shadow under each car.

ENVIRONMENT:
Replace the plain grey background and the generic trees. Around the building, use refined boutique landscaping: multi-stem olive trees, Japanese maples, slender cypresses, ornamental grasses and low shrubs. Nothing may cover the facade. Behind the building, a gently sloping road winds uphill through mature trees, with soft atmospheric depth. No other houses or buildings anywhere. Realistic asphalt, stone curbs and natural lawn.

LIGHT:
Around 4:30 pm, clear late-afternoon sun from the side, warm but natural, long soft shadows, light blue sky with a few thin clouds. Not a sunset, no orange cast.

CAMERA:
Professional architectural photography, straight-on frontal view, building centered in the frame, human eye level (1.65 m), 35mm lens, perfectly vertical lines, no distortion. Cinematic but realistic color grading, high dynamic range, sharp facade, 16:9.

AVOID: extra floors, changed windows, different colors, people, text, logos, other buildings, CGI look, oversaturation.
```

Uyarlama:
- Arabalar 3D dosyada neyse odur, kullanıcıya araba sorma. Bir veya yirmi araba olabilir. Görseldeki her arabayı say; markasını, modelini, rengini ve yerini yaz. Genelde BMW, Mercedes, Audi, Porsche, Volvo gibi bilinen modellerdir. Modelden emin değilsen uydurma: `white SUV, same design as in the image` gibi yaz. Çok araba varsa öndekileri tek tek, uzaktakileri grup hâlinde yaz.
- Görselde araba yoksa CARS bölümünü sil ve AVOID listesine `cars` ekle. Kullanıcı araba eklemek isterse `Add a real [CAR], parked on the road in front of the building, at correct real-world scale. It must not block the building.` kullan.
- Köşe açısında CAMERA satırını `Keep the original camera position and the same corner view, building centered in the frame, 35mm lens, perfectly vertical lines, no distortion.` yap ve yan cephe malzemelerini BUILDING bölümüne ekle.
- Bina bozulursa `human eye level (1.65 m)` yerine `keep the original camera position` yaz. Kamera yüksekliğini SketchUp'ta düzeltmek daha güvenlidir: göz yüksekliği 1,65 m, Two-Point Perspective.

Örnek BUILDING dolgusu (onaylanan proje): `brick ground floor + 5 upper floors`; `beige-brown mixed brick on the ground floor and balcony walls, cream wall panels with thin horizontal and vertical joints, anthracite panels above and below the windows, the anthracite frame wrapping the balconies on the left, top and bottom, light travertine-look stone on the slab edges and roof fascia, brown soffit, clear frameless glass railings, dark grey window frames, dark roof tiles`

## 2. Akşam

SketchUp görseline değil, bitmiş gündüz sonucuna uygulanır. Her açıda aynen kullanılır.

```
Turn this daytime architectural photograph into a photorealistic dusk photograph of the exact same scene. Change only the time of day, the sky and the lighting.

DO NOT CHANGE:
Keep the building geometry, floor count, windows, doors, balconies, roof, and all materials and their true colors exactly as they are. Keep the same camera position, framing, lens, trees, planting, road and lawn. If there are cars, keep every car the same, in the same position, with headlights off. Do not add, remove or move any object except the moon and the small light fixtures described below.

SKY:
Blue hour just after sunset. Soft gradient from muted pink and mauve near the horizon to deep violet-blue above, with a few thin clouds catching faint pink light. A small, thin crescent moon, delicate and slightly hazy, realistic in size, high in the sky to one side of the building and not touching it. Subtle and natural, not a fantasy sky.

LIGHTING:
Very subtle, high-end architectural lighting in soft warm white (2700K-3000K).
- Interior: gentle, dim glow in only some of the windows, at slightly different brightness levels, with sheer curtains and a faint hint of a refined interior. Leave the other windows dark, reflecting the sky.
- Balconies: small, discreet recessed ceiling downlights or thin hidden LED lines, casting a faint soft glow on the brick walls and the glass railings.
- Garden: only a few very low, hidden ground lights, barely noticeable.
No visible glare, no strong beams, no overexposed windows, no colored light.

ATMOSPHERE:
Soft ambient dusk light on the facade, with a faint violet-pink tint only in the reflections on the glass and the car. The facade must stay clearly readable, with visible brick and stone texture and clean shadow detail.

CAMERA:
Professional architectural twilight photography, tripod long exposure, perfectly vertical lines, sharp facade, low noise, cinematic but realistic color grading, 16:9.

AVOID: neon colors, oversaturated purple, orange or yellow cast, every window lit, floodlights, lens flare, oversized moon, stars, wet road, people, text, logos, other buildings, CGI look.
```

Binada tuğla, cam korkuluk veya balkon yoksa ilgili sözcükleri o binanın malzemesine göre değiştir.

İki açıyı eşleştirmek için önce biten akşam sonucunu ikinci görsel olarak ekletip prompt'un sonuna şunu koy:

```
The first image is the photo to edit. The second image is a reference for sky, moon and lighting mood only. Do not copy its camera angle or its car.
```

## 3. Doku ve kalite iyileştirme (D5)

Gündüz ve akşam sonuçlarında aynen kullanılır. Çözünürlüğü kullanıcının seçtiği değere göre yaz (2K veya 4K). Siyah şeritten yalnızca olmaması gereken şey olarak söz et; "şerit varsa koru" gibi bir cümle çıktıya siyah şerit eklenmesine yol açmış olabilir.

```
Use the following prompt exactly as written. Do not rewrite, shorten or add anything. Edit the attached image, do not generate a new one. Generate only 1 image.

OUTPUT FORMAT: 16:9 horizontal landscape image, 2K resolution. The photo must fill the entire canvas edge to edge. No black bars, no letterbox, no borders, no padding, no empty areas. Do not place the photo inside a square canvas. Do not shrink, crop or stretch it.

Enhance the material and texture quality of this image. This is a quality enhancement only, not a redesign. The building must stay identical to the attached image: same shape, floors, windows, balconies, materials and colors.

KEEP IDENTICAL:
Same composition, framing, camera angle and perspective. Keep the building geometry, floor count, windows, doors, balconies, roof, trees, road, sky and every object exactly as they are. If there are cars, keep the same number of cars, each with the same model, color and position. Keep the same time of day, light direction, shadows, brightness, colors and color grading. Any lights that are on or off stay exactly the same.

IMPROVE ONLY:
- Brick: fine surface grain, crisp mortar joints, subtle natural variation
- Cream panels and stone: realistic fine texture, clean sharp joints, natural veining
- Anthracite panels and frames: fine matte metal texture, clean edges
- Glass and railings: clear, realistic reflections and transparency
- Roof tiles: sharp individual tiles with natural depth
- Trees and grass: detailed natural leaves, bark and blades
- Road and curbs: realistic asphalt and stone texture
- Car, if present: clean body lines, sharp chrome, realistic paint and tires

Do not change the scale, pattern or color of any material. Remove noise, blur, jagged edges and AI artifacts. Natural photographic sharpness, not oversharpened.

AVOID: black bars, letterboxing, borders, square format, new objects, removed objects, changed materials, changed colors, relighting, HDR look, plastic surfaces, halos, text, logos.
```

IMPROVE ONLY listesindeki malzemeleri binaya göre uyarla. Araç yalnızca kare çıktı veriyorsa OUTPUT FORMAT bölümünü şununla değiştir ve AVOID listesinden `square format` ifadesini sil:

```
OUTPUT FORMAT: square image, 2K resolution. Keep the original photo at full width and unchanged. Fill the extra space by naturally extending the sky upward and the road and grass downward. No black bars, no borders, no empty areas.
```

## Gerçekçilik (her prompta eklenir)

Bu bölümler gündüz ve akşam promptlarında CAMERA'dan önce yer alır. Akşamda LIGHTING bölümünün yerine aşağıdaki metin geçer.

- Prompttan önce konumu bil. Projede yoksa bir kez sor: adres, koordinat ya da harita bağlantısı.
- Görselin etiketine güvenme. Zemini düz yeşil, yolu düz renk, komşu binaları boş kütle olan görsel ham modeldir. Ham modele akşam promptu (2) uygulanmaz, çünkü o prompt yolu ve ağaçları korur. Önce gündüz üretilir ya da gündüz promptunun ışığı akşama çevrilir.
- ENVIRONMENT bölümünü görseldeki yerleşime göre bölge bölge yaz: ön plan, sol, sağ, arka, ufuk. Emin olmadığın bir şeyi o yere özgüymüş gibi yazma.
- Tarihi ve eski ahşap yapılarda CONDITION bölümünü kullanma.

Her ikisi:

```
CONDITION:
The building is newly completed and well kept: clean true surfaces, crisp edges, evenly aligned panels, fresh joints and spotless glass. Realism comes from light, depth and fine material grain, never from dirt. No stains, streaks, cracks, faded paint or grey cast.

GLASS AND HIGHLIGHTS:
Every pane behaves like real glass. It reflects the actual sky gradient, trees and opposite side of the street, and lets the room behind show through, with the balance changing by viewing angle. Neighbouring panes tilt very slightly differently, so reflections break and shift from window to window with a faint waviness. Glass railings are clear, with a thin greenish edge, a soft highlight along the top and a slight refraction of whatever is behind them. A pale blue or grey tint in the 3D model only stands for clear glass. A few small, natural glints appear where light meets glass edges, metal and car paint, with a very slight bloom around bright sources. No starbursts and no uniform blue or grey fill.

COLOR GRADING:
Developed like a raw photograph by an architectural photographer: neutral whites stay clean, material colors stay true, highlights roll off smoothly, shadows are deep but open, with gentle local contrast. No filter look, no grey haze.
```

Ham modelden başlarken (komşu yapı istenmiyorsa Neighbours satırı ağaç ve bitkiyle değiştirilir):

```
REAL SURROUNDINGS:
Everything around the building in the input image is only a 3D placeholder: the flat green lawn, the plain brown or grey road, blank building masses, copied trees and the empty horizon. Replace every one of them, keeping the same position, levels and real-world scale. None of these flat surfaces may remain visible.
- Ground: asphalt with fine aggregate, faint tyre polish, subtle tone changes, a gutter line and a manhole cover. Pavement made of individual slabs with joints and stone kerbs. Lawn with uneven blades, mixed greens and an irregular edge.
- Neighbours: every blank mass becomes a real, inhabited building with windows, balconies, a roof and entrances, at the same position and height, only lower in contrast than the main building.
- Trees: each one different, with a believable species, trunk, branching and gaps of sky, rooted in soil or a tree pit.
- Depth: clear near, middle and far layers up to the horizon, softened by air. No empty grey or white area.
- One picture: the surroundings share the same light, perspective, grain and color as the building, with contact shadows where things meet the ground. Detail is photographic, softer with distance, not equally sharp everywhere.
```

Gündüz:

```
SHADOWS:
Remove the shadows baked into the input image and rebuild them from the single light described under LIGHT. All shadows share one direction and softness, get softer with distance and keep visible detail inside.
```

Akşam ve gece:

```
LIGHTING:
Realistic evening architectural lighting in warm white (2700K-3000K), balanced against the cooler light of the sky.
- Interior: about a third of the windows are lit, in an irregular pattern, each with its own brightness. Behind the glass there is real depth: a ceiling, a lamp, curtain folds, edges of furniture. Sheer curtains filter the light, brighter close to the lamp and fading towards the sides. Never flat glowing rectangles. The other windows stay dark.
- Light leaving the windows: it falls softly on the reveals, sills, balcony floors, soffits and railings and fades naturally with distance.
- Balconies: small recessed ceiling downlights that graze the wall, so the relief of the material and its joints becomes visible inside each soft pool of light.
- Ground floor: if it is glazed, a dim interior with depth behind the glass and soft light reaching the paving in front.
- Garden: only a few very low, hidden ground lights.
Every light has a source, a soft edge and a natural falloff. No strong beams, no overexposed windows, no colored light.

SHADOWS:
The sun is below the horizon. Remove every sun shadow baked into the input image: on the neighbouring buildings, the facade, the road, the paving and the lawn. No hard-edged or diagonal shadow may remain anywhere. The scene has only soft, wide shadows from the sky light, under the car, eaves, balconies and trees, and short soft ones next to a lamp. The moon is only a small detail in the sky. It lights nothing and casts no visible shadow.

COLOR GRADING:
Developed like a raw photograph by an architectural photographer: neutral whites stay clean, material colors stay true, highlights roll off smoothly, shadows are deep but open, with gentle local contrast. No filter look, no grey haze. Cool sky light and warm interior light are clearly separated and meet softly on the facade. No single violet or blue wash over the whole image.
```

AVOID listesine ekle: `blank building masses, flat green lawn, plain untextured road, empty horizon, opaque blue railings, dirty or aged facade`. Akşam ve gecede ayrıca: `sun shadows, hard-edged shadows, flat glowing windows`.

## Kısa düzeltmeler

- Bina değişti: `The building changed. Restore it exactly as in the original image, keep everything else.`
- Işıklar parlak: `Reduce all artificial lights by 50%, keep everything else identical.`
- Gökyüzü fazla mor: `Make the sky more muted and natural, less purple, keep everything else identical.`
- Cephe karanlık: `Slightly brighten the ambient light on the facade, keep everything else identical.`
- Malzeme rengi kaydı (orijinal görsel ikinci referans olarak eklenir): `The first image is the photo to edit. Match the [MATERIAL] color to the second image. Keep the lighting and everything else identical.`

## Sonuç kontrolü

Kullanıcı çıktıyı paylaşırsa orijinalle karşılaştır: kat ve pencere sayısı, balkonlar, çatı biçimi, malzeme renkleri, araba formu, siyah şerit. Fark varsa açıkça söyle ve ilgili kısa düzeltmeyi ver.