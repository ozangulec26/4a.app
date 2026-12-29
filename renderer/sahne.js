/* Sahne: zaman, hava ve kamera. Yazma çubuğundaki simgeler seçilir, seçim prompta iki dilde girer. */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const NS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"', svg = d => `<svg ${NS}><path d="${d}"/></svg>`;
  const CLOUD = 'M7.500 15.500a3.700 3.700 0 0 1 .3-7.400 5 5 0 0 1 9.500 1.300 3.100 3.100 0 0 1-.3 6.100z', GROUND = 'M3 18.500h18';

  /* anahtar, ad, simge */
  const TIME = [
    ['dogum', 'Gün doğumu', GROUND + 'M7 18.500a5 5 0 0 1 10 0M12 10V4M9.500 6.300L12 3.800l2.500 2.500M4.500 12.500l1.500 1M19.500 12.500l-1.500 1'],
    ['sabah', 'Sabah', GROUND + 'M8 14.500a4 4 0 1 1 8 0M12 7V5M5.800 9.300L7 10.500M18.200 9.300L17 10.500M4 15h1M19 15h1'],
    ['gunduz', 'Gündüz', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1.100 1.100M17.300 17.300l1.100 1.100M5.600 18.400l1.100-1.100M17.300 6.700l1.100-1.100'],
    ['batim', 'Gün batımı', GROUND + 'M7 18.500a5 5 0 0 1 10 0M12 4v6M9.500 7.700L12 10.200l2.500-2.500M4.500 12.500l1.500 1M19.500 12.500l-1.500 1'],
    ['aksam', 'Akşam', GROUND + 'M16.500 11.300A5 5 0 0 1 10.700 4.500a5.200 5.200 0 1 0 5.800 6.800zM19 5v2M18 6h2'],
    ['gece', 'Gece', 'M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700zM17 4v3M15.500 5.500h3'],
  ];
  const AIR = [
    ['acik', 'Yağmursuz, açık', 'M12 3.500s-5.500 6-5.500 10a5.500 5.500 0 0 0 11 0c0-4-5.500-10-5.500-10zM4 4l16 16'],
    ['bulut', 'Bulutlu', CLOUD.replace(/^M7\.500 15\.500/, 'M7.500 17')],
    ['yagmur', 'Yağmurlu', CLOUD + 'M9 18l-.8 2.500M12.500 18l-.8 2.500M16 18l-.8 2.500'],
    ['islak', 'Yağmur sonrası', 'M12 3.500s-4 4.400-4 7.300a4 4 0 0 0 8 0c0-2.900-4-7.300-4-7.300zM3.500 18.500c1.400-1 2.800-1 4.200 0s2.800 1 4.300 0 2.800-1 4.300 0 2.800 1 4.200 0'],
    ['kar', 'Karlı', 'M12 3.500v17M4.600 7.800l14.800 8.500M19.400 7.800L4.600 16.300M9.800 5l2.200 2 2.200-2M9.800 19l2.200-2 2.200 2'],
    ['sis', 'Sisli', 'M4 8h11M18 8h2M4 12h3M10 12h10M4 16h9M16 16h4'],
  ];
  const LEAF = 'M5 19c0-8.500 5-13.500 14.500-14C19.500 14 14.500 19 6.500 18M5 20.500c1-5 4-8.500 8.500-10.500';
  const SEASON = [
    ['ilkbahar', 'İlkbahar', 'M12 9.700a2.300 2.300 0 1 0 0 4.600a2.300 2.300 0 1 0 0-4.600M12 9.700c-2.600-1.700-2.600-5.700 0-6.200 2.600.5 2.600 4.500 0 6.200zM14.200 11.300c.8-3 4.600-4.200 5.900-1.900.3 2.600-3.500 3.900-5.900 1.900zM13.400 13.900c3.100 0 5.400 3.200 3.700 5.200-2.400 1-4.800-2.200-3.700-5.200zM10.600 13.900c1.100 3-1.300 6.200-3.700 5.200-1.700-2 .6-5.200 3.700-5.200zM9.800 11.300c-2.400 2-6.200.7-5.900-1.900 1.300-2.300 5.100-1.100 5.900 1.900z'],
    ['yaz', 'Yaz', 'M12 20.500V11M12 14.500l-3-2.500M12 16.500l3-2.500M12 3.500a5 5 0 0 1 4.800 6.300A3.900 3.900 0 0 1 15.500 17h-7a3.900 3.900 0 0 1-1.300-7.200A5 5 0 0 1 12 3.500z'],
    ['sonbahar', 'Sonbahar', LEAF],
    ['kis', 'Kış', 'M12 21V6M12 12l-4-4M12 12l4-4M12 16.500l-5-4.500M12 16.500l5-4.500M12 6L9.700 3.700M12 6l2.300-2.300'],
  ];
  const ANGLE = [['karsi', 'Karşıdan'], ['kose', 'Köşeden'], ['alcak', 'Alçaktan'], ['drone', 'Drone'], ['kus', 'Kuşbakışı']], DIST = [['yakin', 'Yakın'], ['orta', 'Orta'], ['uzak', 'Uzak']], FRAME = [['yatay', 'Yatay'], ['dikey', 'Dikey'], ['kare', 'Kare']], LENS = [['24', '24 mm'], ['35', '35 mm'], ['50', '50 mm'], ['85', '85 mm']];
  const KUT = window.KUT || { cift: [], uslup: [] }; KUT.adet = KUT.cift.length * KUT.uslup.length;
  const SETS = { t: TIME, w: AIR, m: SEASON, a: ANGLE, d: DIST, o: FRAME, l: LENS }, nameOf = (k, v) => SETS[k].find(x => x[0] === v)?.[1] || '';

  /* ---- metinler: [İngilizce, Türkçe] ---- */
  const SUN = {
    dogum: ['Sunrise, about 15 minutes after the sun clears the horizon. Very low, soft golden-pink sunlight grazing the facade from the side, long gentle shadows, pale sky from peach near the horizon to light blue above, a few thin clouds and a trace of morning haze. True material colors stay readable, no heavy orange cast.', 'Gün doğumu, güneş ufku geçeli yaklaşık 15 dakika olmuş. Cepheyi yandan yalayan çok alçak, yumuşak altın-pembe güneş ışığı, uzun ve yumuşak gölgeler. Gökyüzü ufukta şeftali tonundan yukarıda açık maviye geçer, birkaç ince bulut ve hafif sabah pusu var. Malzemelerin gerçek renkleri okunur kalır, ağır turuncu ton yok.'],
    sabah: ['Around 9:00 am, fresh clear morning sun from the side, neutral to slightly cool daylight, crisp medium-length shadows, clean pale blue sky with a few light clouds. Not a sunset, no orange cast.', 'Saat 9.00 civarı, yandan gelen berrak sabah güneşi, nötr ya da hafif serin gün ışığı, net ve orta uzunlukta gölgeler, birkaç hafif bulutlu temiz açık mavi gökyüzü. Gün batımı değil, turuncu ton yok.'],
    gunduz: ['Around 4:30 pm, clear late-afternoon sun from the side, warm but natural, long soft shadows, light blue sky with a few thin clouds. Not a sunset, no orange cast.', 'Saat 16.30 civarı, yandan gelen berrak ikindi güneşi, sıcak ama doğal, uzun ve yumuşak gölgeler, birkaç ince bulutlu açık mavi gökyüzü. Gün batımı değil, turuncu ton yok.'],
    batim: ['Sunset, the last 20 minutes before the sun goes down. Low warm golden sunlight from the side, long soft shadows, sky from warm amber near the horizon through soft pink to muted blue above, a few thin clouds lit from below. Warm light only on the sunlit surfaces, true material colors stay readable, no overall orange filter.', 'Gün batımı, güneş kaybolmadan önceki son 20 dakika. Yandan gelen alçak, sıcak altın güneş ışığı, uzun ve yumuşak gölgeler. Gökyüzü ufukta sıcak amberden yumuşak pembeye, yukarıda sönük maviye geçer, birkaç ince bulut alttan aydınlanır. Sıcak ışık yalnızca güneş alan yüzeylerde, malzemelerin gerçek renkleri okunur, görselin tamamında turuncu filtre yok.'],
  };
  const SOFT = {
    dogum: ['Sunrise behind clouds. Soft pale pink-grey light, low from the side, no direct sun, very soft shadows. True material colors stay readable.', 'Bulutların ardında gün doğumu. Yandan ve alçaktan gelen yumuşak, soluk pembe-gri ışık, doğrudan güneş yok, çok yumuşak gölgeler. Malzemelerin gerçek renkleri okunur.'],
    sabah: ['Around 9:00 am, soft slightly cool diffused daylight, no direct sun, very soft shadows. True material colors stay readable.', 'Saat 9.00 civarı, yumuşak ve hafif serin, dağınık gün ışığı, doğrudan güneş yok, çok yumuşak gölgeler. Malzemelerin gerçek renkleri okunur.'],
    gunduz: ['Afternoon, soft neutral diffused daylight, no direct sun, very soft shadows. True material colors stay readable.', 'Öğleden sonra, yumuşak ve nötr, dağınık gün ışığı, doğrudan güneş yok, çok yumuşak gölgeler. Malzemelerin gerçek renkleri okunur.'],
    batim: ['Sunset behind broken clouds, a muted amber and mauve glow near the horizon, soft low light, very soft shadows, no overall orange filter. True material colors stay readable.', 'Parçalı bulutların ardında gün batımı, ufukta sönük amber ve leylak parıltısı, yumuşak ve alçak ışık, çok yumuşak gölgeler, görselin tamamında turuncu filtre yok. Malzemelerin gerçek renkleri okunur.'],
  };
  const WX = {
    acik: ['Dry and clear. Dry road and dry surfaces, clean air, no rain, no wet reflections.', 'Kuru ve açık. Yol ve yüzeyler kuru, hava temiz, yağmur yok, ıslak yansıma yok.'],
    bulut: ['Dry, overcast. An even layer of light grey clouds with subtle natural texture. Dry road and dry surfaces. Bright and clean, not gloomy.', 'Kuru ve bulutlu. Hafif doğal dokulu, eşit yayılmış açık gri bulut tabakası. Yol ve yüzeyler kuru. Aydınlık ve temiz, kasvetli değil.'],
    yagmur: ['Steady light rain. Fine, realistic rain streaks, visible mainly against darker areas. Wet asphalt with soft, natural reflections, small puddles along the curb, slightly darkened wet stone and paving, water drops on any cars. Layered rain clouds. The facade stays clearly readable. No storm, no lightning.', 'Sürekli, hafif yağmur. İnce ve gerçekçi yağmur çizgileri, daha çok koyu alanların önünde görünür. Yumuşak ve doğal yansımalı ıslak asfalt, kaldırım kenarında küçük su birikintileri, hafif koyulaşmış ıslak taş ve zemin, varsa arabaların üstünde su damlaları. Katmanlı yağmur bulutları. Cephe net okunur. Fırtına ve şimşek yok.'],
    islak: ['Just after the rain. It is not raining any more. Wet asphalt with soft, natural reflections of the building and sky, a few small puddles, damp paving, fresh clean air, clouds breaking up.', 'Yağmurdan hemen sonra. Artık yağmıyor. Binayı ve gökyüzünü yumuşakça yansıtan ıslak asfalt, birkaç küçük su birikintisi, nemli zemin, temiz hava, dağılmaya başlayan bulutlar.'],
    kar: ['Fresh light snow. A thin, natural layer on the roof, lawn, shrubs, branches and road edges, with the road partly cleared and a few slow flakes in the air. Snow must not hide the facade materials. Soft winter sky.', 'Taze, hafif kar. Çatıda, çimde, çalılarda, dallarda ve yol kenarlarında ince, doğal bir kar tabakası, yol kısmen açılmış, havada yavaş düşen birkaç kar tanesi. Kar cephe malzemelerini örtmez. Yumuşak kış gökyüzü.'],
    sis: ['Light fog. The distance fades softly into pale haze, gentle atmospheric depth behind the building. The building itself stays sharp, clear and with true colors.', 'Hafif sis. Uzak plan yumuşakça soluk pusa karışır, binanın arkasında hafif bir atmosfer derinliği var. Bina net, keskin ve gerçek renklerinde kalır.'],
  };
  const GROW = {
    ilkbahar: ['Spring. Fresh light-green new leaves, a few trees in soft white or pale pink blossom, lush young lawn and early flowers in the planting.', 'İlkbahar. Taze açık yeşil yapraklar, yumuşak beyaz ya da soluk pembe çiçek açmış birkaç ağaç, canlı taze çim ve bitkilerde ilk çiçekler.'],
    yaz: ['Summer. Full, deep green foliage, dense healthy lawn, mature planting.', 'Yaz. Dolgun, koyu yeşil yapraklar, sık ve sağlıklı çim, gelişmiş bitkiler.'],
    sonbahar: ['Autumn. Deciduous leaves in natural, muted amber, rust and ochre, some fallen leaves on the lawn and along the curb, evergreens stay green. The seasonal color stays on the plants and must not tint the building.', 'Sonbahar. Yaprak döken ağaçlarda doğal, sönük amber, kiremit ve hardal tonları, çimde ve kaldırım kenarında dökülmüş yapraklar, her dem yeşil bitkiler yeşil kalır. Mevsim rengi bitkilerde kalır, binaya yansımaz.'],
    kis: ['Winter. Deciduous trees are bare with fine natural branches, evergreens stay green, muted winter lawn. No snow unless WEATHER describes it.', 'Kış. Yaprak döken ağaçlar ince doğal dallarıyla çıplak, her dem yeşil bitkiler yeşil kalır, çim kış tonunda. HAVA bölümünde yazmıyorsa kar yok.'],
  };
  const VIEW = {
    karsi: ['straight-on frontal view, building centered in the frame, human eye level (1.65 m)', 'tam karşıdan bakış, bina kadrajın ortasında, insan göz hizası (1,65 m)'],
    kose: ['three-quarter corner view showing the front and one side facade, building centered in the frame, human eye level (1.65 m)', 'ön cepheyi ve bir yan cepheyi gösteren köşe bakışı, bina kadrajın ortasında, insan göz hizası (1,65 m)'],
    alcak: ['low-angle view, camera about 0.5 m above the ground, looking slightly up, building centered in the frame', 'alçak açı, kamera yerden yaklaşık 0,5 m yukarıda, hafif yukarı bakıyor, bina kadrajın ortasında'],
    drone: ['elevated drone view from the front, camera about 12 to 15 m high, tilted about 20 degrees down, roof partly visible, building centered in the frame', 'önden yükseltilmiş drone bakışı, kamera yaklaşık 12-15 m yükseklikte, yaklaşık 20 derece aşağı eğik, çatı kısmen görünür, bina kadrajın ortasında'],
    kus: ['high aerial bird\'s-eye view, camera about 40 m high, tilted about 55 degrees down, roof and garden layout clearly visible, building centered in the frame', 'yüksekten kuşbakışı, kamera yaklaşık 40 m yükseklikte, yaklaşık 55 derece aşağı eğik, çatı ve bahçe düzeni net görünür, bina kadrajın ortasında'],
    ayni: ['same camera position and viewing direction as in the input image, building centered in the frame', 'girdi görselindeki kamera konumu ve bakış yönü aynı, bina kadrajın ortasında'],
  };
  const FAR = { yakin: ['close framing, the building fills about 85 percent of the frame', 'yakın kadraj, bina kadrajın yaklaşık yüzde 85\'ini doldurur'], orta: ['medium framing, the building fills about 65 percent of the frame', 'orta kadraj, bina kadrajın yaklaşık yüzde 65\'ini doldurur'], uzak: ['wide framing from further away, the building fills about 40 percent of the frame, with more road, garden and sky visible', 'daha uzaktan geniş kadraj, bina kadrajın yaklaşık yüzde 40\'ını doldurur, yol, bahçe ve gökyüzü daha çok görünür'] };
  const RATIO = { yatay: ['16:9 horizontal', '16:9 yatay'], dikey: ['9:16 vertical portrait', '9:16 dikey'], kare: ['1:1 square', '1:1 kare'] };
  const HIDDEN = ['If a side of the building is not visible in the input image, continue the visible floors, windows and materials consistently. Do not invent new features.', 'Binanın girdi görselinde görünmeyen bir yüzü varsa görünen katları, pencereleri ve malzemeleri tutarlı biçimde sürdür. Yeni öğe uydurma.'];
  const wet = w => w === 'yagmur' || w === 'islak', dull = w => ['bulut', 'yagmur', 'kar', 'sis'].includes(w), camSet = s => !!(s.a || s.d || s.o || s.l);
  function camera(s, L, dusk) {
    const v = VIEW[s.a || (dusk || !s.a && s.corner ? 'ayni' : 'karsi')][L], high = s.a === 'drone' || s.a === 'kus', r = RATIO[s.o || 'yatay'][L], parts = [v, s.d && FAR[s.d][L], (s.l || '35') + (L ? ' mm lens' : 'mm lens'), high ? ['natural perspective, no distortion', 'doğal perspektif, bozulma yok'][L] : ['perfectly vertical lines, no distortion', 'dikey çizgiler kusursuz düz, bozulma yok'][L]].filter(Boolean).join(', ');
    return (L ? 'Profesyonel mimari fotoğraf, ' : 'Professional architectural photography, ') + parts + '. ' + (dusk ? ['Tripod long exposure, sharp facade, low noise, cinematic but realistic color grading, ', 'Tripodla uzun pozlama, keskin cephe, düşük kumlanma, sinematik ama gerçekçi renkler, '][L] : ['Cinematic but realistic color grading, high dynamic range, sharp facade, ', 'Sinematik ama gerçekçi renkler, geniş ışık aralığı, keskin cephe, '][L]) + r + '.' + (s.a && s.a !== 'karsi' ? ' ' + HIDDEN[L] : '');
  }

  /* ---- Türkçe ana metinler (İngilizceleri programdaki kural dosyasından gelir) ---- */
  const TR = {
    1: `Bu SketchUp görselini fotogerçekçi bir mimari fotoğrafa dönüştür. Bu yalnızca malzeme ve ışık dönüşümüdür, yeniden tasarım değildir.

BİNA – DEĞİŞTİRME:
Geometriyi, oranları, kat sayısını ([FLOORS]), pencere ve kapı yerlerini, balkonları ve çatı biçimini aynen koru. Her malzemeyi kendi yerinde ve renginde tut: [MATERIALS, COLORS AND WHERE EACH ONE IS]. Hiçbir şey ekleme, çıkarma, taşıma ya da biçimini değiştirme. Yalnızca gerçek doku, camlarda doğal yansıma, temas gölgeleri ve hafif yüzey farklılıkları ekle.

ARABALAR:
Her 3D arabayı aynı arabanın gerçek üretim hâliyle değiştir: [CAR LIST: MODEL, COLOR AND POSITION OF EACH ONE]. Tam olarak [NUMBER] araba kalsın, her birinin modeli, rengi, yeri, boyutu ve yönü görseldekiyle aynı olsun. Araba ekleme, çıkarma, değiştirme. Doğru gövde hatları, markaya uygun ızgara, farlar ve jantlar, gerçek lastikler, gökyüzünü ve ağaçları yansıtan parlak boya, her arabanın altında doğal gölge.

ÇEVRE:
Düz gri arka planı ve basit ağaçları değiştir. Binanın çevresinde özenli bir peyzaj olsun: çok gövdeli zeytin ağaçları, Japon akçaağaçları, ince serviler, süs otları ve alçak çalılar. Hiçbir şey cepheyi kapatmasın. Binanın arkasında, olgun ağaçların arasından hafif eğimle yukarı kıvrılan bir yol, yumuşak atmosfer derinliği. Başka ev ya da bina yok. Gerçekçi asfalt, taş bordür ve doğal çim.

IŞIK:
${SUN.gunduz[1]}

KAMERA:
${camera({}, 1)}

KAÇIN: fazladan kat, değişen pencere, farklı renk, insan, yazı, logo, başka bina, bilgisayar grafiği görünümü, aşırı doygunluk.`,
    2: `Bu gündüz mimari fotoğrafını aynı sahnenin fotogerçekçi alacakaranlık fotoğrafına dönüştür. Yalnızca günün saatini, gökyüzünü ve aydınlatmayı değiştir.

DEĞİŞTİRME:
Binanın geometrisini, kat sayısını, pencerelerini, kapılarını, balkonlarını, çatısını, bütün malzemelerini ve gerçek renklerini aynen koru. Kamera konumunu, kadrajı, lensi, ağaçları, bitkileri, yolu ve çimi aynı tut. Araba varsa her biri aynı yerde, aynı hâliyle ve farları kapalı kalsın. Ay ve aşağıda anlatılan küçük ışıklar dışında nesne ekleme, çıkarma, taşıma.

GÖKYÜZÜ:
Gün batımından hemen sonraki mavi saat. Ufukta sönük pembe ve leylaktan yukarıda koyu mor-maviye yumuşak geçiş, hafif pembe ışık alan birkaç ince bulut. Yüksekte, binanın yanında ve ona değmeyen, gerçekçi boyutta, ince ve hafif puslu küçük bir hilal. Sade ve doğal, masal gökyüzü değil.

AYDINLATMA:
Yumuşak sıcak beyaz (2700K-3000K), çok sade ve nitelikli mimari aydınlatma.
- İç mekân: yalnızca bazı pencerelerde, birbirinden biraz farklı parlaklıkta, loş ve yumuşak ışık, tül perdeler ve arkasında zarif iç mekânın hafif izi. Diğer pencereler karanlık kalsın, gökyüzünü yansıtsın.
- Balkonlar: tavanda küçük gömme spotlar ya da ince gizli LED çizgiler, tuğla duvarlarda ve cam korkuluklarda hafif, yumuşak ışık.
- Bahçe: yalnızca birkaç alçak, gizli, zor fark edilen zemin ışığı.
Göz alan parlama, sert ışık huzmesi, patlamış pencere ve renkli ışık yok.

ATMOSFER:
Cephede yumuşak alacakaranlık ışığı, hafif mor-pembe ton yalnızca camdaki ve arabadaki yansımalarda. Cephe net okunur kalsın, tuğla ve taş dokusu görünsün, gölge ayrıntıları temiz olsun.

KAMERA:
Profesyonel alacakaranlık mimari fotoğrafı, tripodla uzun pozlama, kusursuz dikey çizgiler, keskin cephe, düşük kumlanma, sinematik ama gerçekçi renkler, 16:9.

KAÇIN: neon renkler, aşırı doygun mor, turuncu ya da sarı ton, bütün pencerelerin yanması, projektör, lens parlaması, büyük ay, yıldızlar, ıslak yol, insan, yazı, logo, başka bina, bilgisayar grafiği görünümü.`,
    3: `Aşağıdaki metni aynen kullan. Yeniden yazma, kısaltma ya da ekleme yapma. Ekli görseli düzenle, yenisini üretme. Yalnızca 1 görsel üret.

ÇIKTI: 16:9 yatay görsel, 2K çözünürlük. Fotoğraf kadrajı kenardan kenara doldursun. Siyah şerit, kenarlık ve boş alan yok. Fotoğrafı kare bir tuvale yerleştirme. Küçültme, kırpma ya da esnetme.

Bu görselin malzeme ve doku kalitesini artır. Bu yalnızca kalite iyileştirmesidir, yeniden tasarım değildir. Bina ekli görselle aynı kalsın: biçim, katlar, pencereler, balkonlar, malzemeler ve renkler aynı.

AYNI KALSIN:
Kompozisyon, kadraj, kamera açısı ve perspektif aynı. Bina geometrisi, kat sayısı, pencereler, kapılar, balkonlar, çatı, ağaçlar, yol, gökyüzü ve her nesne aynen kalsın. Araba varsa sayısı, modelleri, renkleri ve yerleri aynı kalsın. Günün saati, ışık yönü, gölgeler, parlaklık ve renkler aynı. Yanan ya da sönük ışıklar olduğu gibi kalsın.

YALNIZCA BUNLARI İYİLEŞTİR:
- Tuğla: ince yüzey dokusu, net derzler, hafif doğal farklılık
- Krem paneller ve taş: gerçekçi ince doku, temiz derzler, doğal damar
- Antrasit panel ve çerçeveler: ince mat metal dokusu, temiz kenarlar
- Cam ve korkuluklar: net, gerçekçi yansıma ve saydamlık
- Çatı kiremidi: derinliği olan, tek tek seçilen kiremitler
- Ağaç ve çim: ayrıntılı doğal yaprak, kabuk ve çim
- Yol ve bordür: gerçekçi asfalt ve taş dokusu
- Araba varsa: temiz gövde hatları, net krom, gerçekçi boya ve lastik

Hiçbir malzemenin ölçeğini, desenini ya da rengini değiştirme. Kumlanmayı, bulanıklığı, tırtıklı kenarları ve yapay zekâ kusurlarını temizle. Doğal fotoğraf keskinliği, aşırı keskin değil.

KAÇIN: siyah şerit, kenarlık, kare biçim, yeni nesne, silinen nesne, değişen malzeme, değişen renk, yeniden ışıklandırma, HDR görünümü, plastik yüzey, hale, yazı, logo.`,
  };
  const H = { ENVIRONMENT: ['ENVIRONMENT', 'ÇEVRE'], DETAILS: ['DETAILS', 'AYRINTI'], STYLE: ['STYLE', 'ÜSLUP'], LOCATION: ['LOCATION', 'KONUM'], LIGHTING: ['LIGHTING', 'AYDINLATMA'], SEASON: ['SEASON', 'MEVSİM'], LIGHT: ['LIGHT', 'IŞIK'], WEATHER: ['WEATHER', 'HAVA'], CAMERA: ['CAMERA', 'KAMERA'], SKY: ['SKY', 'GÖKYÜZÜ'], CARS: ['CARS', 'ARABALAR'], AVOID: ['AVOID', 'KAÇIN'], ATMOSPHERE: ['ATMOSPHERE', 'ATMOSFER'] };
  const block = n => { const t = window.RS.SKILL, i = t.indexOf('\n## ' + n + '.'), a = t.indexOf('```\n', i); return i < 0 || a < 0 ? '' : t.slice(a + 4, t.indexOf('\n```', a)); };
  const sec = (t, k, L, f) => { const h = H[k][L] + ':\n', i = t.indexOf(h); if (i < 0) return t; const a = i + h.length, z = t.indexOf('\n\n', a); return t.slice(0, a) + f(t.slice(a, z < 0 ? undefined : z)) + (z < 0 ? '' : t.slice(z)); };
  const before = (t, k, L, s) => t.replace(H[k][L] + ':\n', () => s + '\n\n' + H[k][L] + ':\n');
  const part = (t, k, L) => { const h = H[k][L] + ':\n', i = t.indexOf(h), z = t.indexOf('\n\n', i); return i < 0 ? '' : t.slice(i, z < 0 ? undefined : z); };
  const swap = (t, a, b) => t.replace(a, () => b);

  /* iş: gunduz, aksam, doku. b yoksa köşeli parantezler kalır, onları Claude görsele göre doldurur */
  /* prompt-master standardı (Template J, var olan görseli düzenleme): önce değişmeyecekler, sonra yalnızca değişenler,
     ne kadar değişeceği, üslup, ölçülebilir bitiş koşulu ve kaçınılacaklar. Her cümle bir iş görür, tekrar yok */
  const T = {
    ref: { ham: ['Reference image: attached, a raw 3D model view (SketchUp). Edit this image. NEVER generate a new scene.', 'Referans görsel: ekte, ham 3D model görünümü (SketchUp). Bu görseli düzenle. ASLA yeni bir sahne üretme.'], foto: ['Reference image: attached, a finished daytime architectural photograph. Edit this image. NEVER generate a new scene.', 'Referans görsel: ekte, bitmiş bir gündüz mimari fotoğrafı. Bu görseli düzenle. ASLA yeni bir sahne üretme.'] },
    task: { gunduz: ['Task: turn it into a photorealistic architectural photograph.', 'Görev: fotogerçekçi bir mimari fotoğrafa dönüştür.'], aksam: ['Task: turn it into a photorealistic architectural dusk photograph.', 'Görev: fotogerçekçi bir alacakaranlık mimari fotoğrafına dönüştür.'], gece: ['Task: turn it into a photorealistic architectural night photograph.', 'Görev: fotogerçekçi bir gece mimari fotoğrafına dönüştür.'] },
    head: { keep: ['KEEP EXACTLY THE SAME', 'AYNEN KALACAK'], change: ['CHANGE', 'DEĞİŞECEK'], much: ['HOW MUCH TO CHANGE', 'NE KADAR DEĞİŞECEK'], style: ['STYLE', 'ÜSLUP'], done: ['DONE WHEN', 'BİTİŞ KOŞULU'], avoid: ['AVOID', 'KAÇIN'] },
    lab: { SURROUND: ['Surroundings', 'Çevre'], PLACE: ['Placeholders', 'Yer tutucular'], DETAILS: ['Building texture', 'Yapı dokusu'], CONDITION: ['Condition', 'Durum'], LOCATION: ['Location', 'Konum'], LIGHT: ['Light', 'Işık'], SKY: ['Sky', 'Gökyüzü'], LIGHTING: ['Lighting', 'Aydınlatma'], SEASON: ['Season', 'Mevsim'], WEATHER: ['Weather', 'Hava'], SHADOWS: ['Shadows', 'Gölgeler'], GLASS: ['Glass', 'Cam'], CAMERA: ['Camera', 'Kamera'] },
    ham: ['Everything around the building is a 3D placeholder. Replace all of it at the same position, level and scale: flat lawn becomes grass with uneven blades and an irregular edge, plain road becomes asphalt with fine aggregate, gutter line and stone kerbs, paving becomes jointed slabs, copied trees become different real trees rooted in soil, [N], the empty horizon becomes near, middle and far layers softened by air.', 'Binanın çevresindeki her şey 3D yer tutucudur. Hepsini aynı yerde, kotta ve ölçekte değiştir: düz çim, boyları farklı ve kenarı düzensiz çimene; düz yol, ince agregalı, su oluklu ve taş bordürlü asfalta; kaldırım, derzli plaklara; kopya ağaçlar, toprağa oturmuş farklı gerçek ağaçlara; [N]; boş ufuk, hava ile yumuşayan yakın, orta ve uzak katmanlara dönüşür.'],
    near: [['blank masses become real inhabited buildings with windows, balconies, roofs and entrances, lower in contrast than the main building', 'boş kütleler, pencereli, balkonlu, çatılı ve girişli, ana binadan daha az kontrastlı gerçek binalara'], ['blank masses become mature trees and planting', 'boş kütleler, olgun ağaçlara ve bitkilere']],
    fresh: ['newly completed, clean surfaces, crisp edges, aligned panels, spotless glass.', 'yeni tamamlanmış, temiz yüzeyler, net kenarlar, düzgün hizalı paneller, lekesiz cam.'],
    lamp: ['warm white (2700K-3000K). About a third of the windows are lit in an irregular pattern, each at its own brightness, with visible depth behind the glass: ceiling, lamp, curtain folds, furniture edges. Sheer curtains filter the light, brightest near the lamp. Light spills onto reveals, sills, balcony floors and railings and fades with distance. Small recessed balcony downlights graze the wall and reveal its joints. A glazed ground floor shows a dim interior and lights the paving in front. A few low hidden garden lights. Every light has a source, a soft edge and natural falloff.', 'sıcak beyaz (2700K-3000K). Pencerelerin yaklaşık üçte biri düzensiz bir dağılımla yanar, her birinin parlaklığı farklıdır, camın arkasında derinlik görünür: tavan, lamba, perde kıvrımı, mobilya kenarı. Tül perde ışığı süzer, lambaya yakın yer en parlaktır. Işık pencere kenarına, denizliğe, balkon zeminine ve korkuluğa düşer, uzaklaştıkça azalır. Küçük gömme balkon spotları duvarı yalar ve derzleri gösterir. Camlı zemin katta loş bir iç mekân görünür, öndeki kaplamayı aydınlatır. Birkaç alçak, gizli bahçe ışığı. Her ışığın kaynağı, yumuşak kenarı ve doğal azalışı vardır.'],
    dusk: ['the sun is below the horizon. Remove every sun shadow from the reference: neighbouring buildings, facade, road, paving, lawn. Only soft, wide sky-light shadows remain under cars, eaves, balconies and trees.', 'güneş ufkun altında. Referanstaki bütün güneş gölgelerini sil: komşu binalar, cephe, yol, kaldırım, çim. Yalnızca araba, saçak, balkon ve ağaç altında gökyüzü ışığının yumuşak, geniş gölgeleri kalır.'], moon: [' The moon lights nothing and casts no shadow.', ' Ay hiçbir yeri aydınlatmaz, gölge yapmaz.'],
    sun: ['remove the shadows baked into the reference and rebuild them from the single light above, one direction, one softness, with visible detail inside.', 'referansta kalmış gölgeleri sil, yukarıdaki tek ışığa göre yeniden kur: tek yön, tek yumuşaklık, içinde ayrıntı görünür.'], flat: ['remove the hard shadows baked into the reference. The light is diffused, so only soft contact shadows without direction remain.', 'referansta kalmış sert gölgeleri sil. Işık dağınıktır, yalnızca yönü olmayan yumuşak temas gölgeleri kalır.'],
    glass: ['clear glass that reflects the actual sky gradient, trees and street and shows the room behind, the balance changing with viewing angle. Neighbouring panes tilt slightly, so reflections break and shift from window to window. Railings are clear, with a thin greenish edge, a soft highlight on top and slight refraction. Blue or grey glass in the reference only stands for clear glass. A few small natural glints on glass edges, metal and car paint.', 'gökyüzünün gerçek ton geçişini, ağaçları ve sokağı yansıtan, arkasındaki odayı da gösteren saydam cam, dengesi bakış açısına göre değişir. Yan yana camların eğimi çok az farklıdır, yansımalar pencereden pencereye kırılır ve kayar. Korkuluklar saydamdır, ince yeşilimsi kenarı, üstte yumuşak parıltısı ve hafif kırılması vardır. Referanstaki mavi ya da gri cam yalnızca saydam camı temsil eder. Cam kenarında, metalde ve araba boyasında birkaç küçük, doğal parıltı.'],
    much: { ham: ['Building shape and colors: none, only realistic material texture. Surroundings, light and shadows: complete.', 'Bina biçimi ve renkleri: hiç, yalnızca gerçekçi malzeme dokusu. Çevre, ışık ve gölge: tamamen.'], foto: ['Building, camera and object positions: none. Sky, light, shadows and reflections: complete.', 'Bina, kamera ve nesnelerin yeri: hiç. Gökyüzü, ışık, gölge ve yansıma: tamamen.'] },
    style: ['Photorealistic architectural photograph developed from a raw file: clean neutral whites, true material colors, smooth highlight roll-off, deep but open shadows, perfectly vertical lines. One light, perspective and grain for the building and its surroundings, detail softer with distance.', 'Ham dosyadan işlenmiş fotogerçekçi mimari fotoğraf: temiz nötr beyazlar, gerçek malzeme renkleri, yumuşak parlak geçişler, derin ama okunur gölgeler, tam dik çizgiler. Bina ve çevresi aynı ışık, perspektif ve kumlanmada, ayrıntı uzaklaştıkça yumuşar.'], cool: [' Cool sky light and warm interior light stay clearly separated, and the facade stays readable.', ' Serin gökyüzü ışığı ile sıcak iç ışık net ayrılır, cephe okunur kalır.'],
  };
  const inner = (t, k, L) => part(t, k, L).replace(/^[^\n]*\n/, '').trim();
  function build(job, b, s, L, res, where) {
    const src = base(job, b, s, L, res, where); if (job === 'doku') return src;
    const foto = job === 'aksam', dark = job !== 'gunduz', night = s.t === 'gece', got = k => inner(src, k, L), o = [], h = k => T.head[k][L] + ':', item = (k, x) => x && o.push('- ' + T.lab[k][L] + ': ' + x), ratio = RATIO[s.o || 'yatay'][L], moved = camSet(s), cars = String(b?.c || '').split('\n').map(x => x.trim()).filter(Boolean), lib = where?.lib?.[L ? 'tr' : 'en'];
    const list = src.slice(src.lastIndexOf('\n' + T.head.avoid[L] + ': ') + T.head.avoid[L].length + 3).replace(/\.\s*$/, ''), alone = list.includes(L ? 'başka bina' : 'other buildings') && !foto;
    o.push(T.ref[foto ? 'foto' : 'ham'][L], T.task[dark ? (night ? 'gece' : 'aksam') : 'gunduz'][L], '', h('keep'));
    if (foto) o.push(...(L ? ['- Bina: biçim, kat sayısı, pencere, kapı, balkon ve çatı.', '- Bütün malzemeler ve gerçek renkleri.', '- Arabalar: sayı, model, renk ve yer, farlar kapalı.', '- Ağaçların, bitkilerin, yolun ve çimin yeri.', ...(moved ? [] : ['- Kamera konumu, kadraj ve lens.'])] : ['- Building: shape, floor count, windows, doors, balconies and roof.', '- All materials and their true colors.', '- Cars: number, model, color and position, headlights off.', '- Positions of trees, planting, road and lawn.', ...(moved ? [] : ['- Camera position, framing and lens.'])]));
    else {
      const f = b?.f || '[FLOORS]', m = String(b?.m || '[MATERIALS]').replace(/\s*\n\s*/g, ', ');
      o.push(L ? `- Bina: biçim, oranlar, kat sayısı (${f}), pencere ve kapı yerleri, balkonlar, çatı.` : `- Building: geometry, proportions, floor count (${f}), window and door positions, balconies, roof.`, L ? `- Malzemeler, her biri kendi yerinde ve renginde: ${m}.` : `- Materials, each in its exact place and color: ${m}.`);
      if (cars.length) o.push(L ? `- Arabalar, tam ${cars.length} adet: ${cars.join('; ')}. Modeli, rengi, yeri, boyutu ve yönü aynı. Her birini aynı arabanın gerçek üretim hâliyle göster.` : `- Cars, exactly ${cars.length}: ${cars.join('; ')}. Same model, color, position, size and direction, each rendered as the real production car.`);
      if (!moved) o.push(L ? '- Kamera: girdi görselindeki konum ve bakış yönü.' : '- Camera: the same camera position and viewing direction as in the input image.');
    }
    o.push('', h('change'));
    if (!foto) { item('PLACE', T.ham[L].replace('[N]', () => T.near[alone ? 1 : 0][L])); item('SURROUND', got('ENVIRONMENT')); item('LOCATION', got('LOCATION')); if (lib) item('DETAILS', lib.detay); }
    if (!where?.old) item('CONDITION', T.fresh[L]);
    if (dark) { item('SKY', got('SKY')); item('LIGHTING', T.lamp[L]); } else item('LIGHT', got('LIGHT'));
    item('SHADOWS', dark ? T.dusk[L] + (dull(s.w) ? '' : T.moon[L]) : T[dull(s.w) ? 'flat' : 'sun'][L]); item('GLASS', T.glass[L]); item('SEASON', got('SEASON')); item('WEATHER', got('WEATHER')); if (moved) item('CAMERA', got('CAMERA'));
    o.push('', h('much'), T.much[foto ? 'foto' : 'ham'][L], '', h('style'), T.style[L] + (dark ? T.cool[L] : '') + (lib && !foto ? ' ' + lib.uslup : ''), '', h('done'));
    o.push(...(L ? ['- Kat, pencere ve balkon sayısı referansla aynı.', '- Her malzeme kendi renginde ve yerinde.', ...(foto ? [] : [cars.length ? `- Görselde tam ${cars.length} araba var.` : '- Görselde araba yok.', '- Düz yer tutucu yüzey, boş kütle ya da boş ufuk görünmüyor.']), ...(dark ? ['- Güneş gölgesi görünmüyor.'] : []), `- Görsel ${ratio}, kenardan kenara dolu, esnetilmemiş.`] : ['- Floor, window and balcony counts match the reference.', '- Every material has its own color and place.', ...(foto ? [] : [cars.length ? `- Exactly ${cars.length} ${cars.length > 1 ? 'cars are' : 'car is'} visible.` : '- No car is visible.', '- No flat placeholder surface, blank mass or empty horizon is visible.']), ...(dark ? ['- No sun shadow is visible.'] : []), `- The image is ${ratio}, filled edge to edge, not stretched.`]));
    const keepAll = foto ? list.replace(L ? 'başka bina' : 'other buildings', L ? 'yeni bina' : 'new buildings') : list, extra = [...(dark ? (L ? ['düz parlayan pencere', 'sert huzme', 'renkli ışık'] : ['flat glowing windows', 'strong beams', 'colored light']) : []), ...(L ? ['mat mavi korkuluk', 'gri perde', 'yıldız biçimli parlama'] : ['opaque blue railings', 'grey haze', 'starbursts']), ...(where?.old ? [] : [L ? 'kirli ya da eskimiş cephe' : 'dirty or aged facade'])];
    o.push('', h('avoid') + ' ' + [...new Set([...keepAll.split(/,\s*/), ...extra].map(x => x.trim()).filter(Boolean))].join(', ') + '.');
    return o.join('\n');
  }
  function base(job, b, s, L, res, where) {
    /* akşam ya da gece, doğrudan SketchUp görselinden: gündüz metninin ışığı yerine akşamın gökyüzü ve aydınlatması */
    if (job === 'dogrudan') {
      const e = base('aksam', null, { t: s.t, w: s.w }, L, res), light = ['SKY', 'LIGHTING', 'ATMOSPHERE'].map(k => part(e, k, L)).join('\n\n'), h = H.LIGHT[L] + ':\n';
      let t = base('gunduz', b, { ...s, t: undefined }, L, res, where); const i = t.indexOf(h), z = t.indexOf('\n\n', i); t = t.slice(0, i) + light + t.slice(z);
      return L ? t.replace('fotogerçekçi bir mimari fotoğrafa dönüştür', s.t === 'gece' ? 'fotogerçekçi bir gece mimari fotoğrafına dönüştür' : 'fotogerçekçi bir alacakaranlık mimari fotoğrafına dönüştür') : t.replace('into a photorealistic architectural photograph', s.t === 'gece' ? 'into a photorealistic architectural night photograph' : 'into a photorealistic architectural dusk photograph');
    }
    let t = L ? TR[{ gunduz: 1, aksam: 2, doku: 3 }[job]] : block({ gunduz: 1, aksam: 2, doku: 3 }[job]);
    if (job === 'gunduz') {
      if (b) {
        const cars = String(b.c || '').split('\n').map(x => x.trim()).filter(Boolean); t = swap(swap(t, '[FLOORS]', b.f), '[MATERIALS, COLORS AND WHERE EACH ONE IS]', b.m.replace(/\s*\n\s*/g, ', '));
        if (cars.length) t = swap(swap(t, '[CAR LIST: MODEL, COLOR AND POSITION OF EACH ONE]', cars.join('; ')), '[NUMBER]', String(cars.length)).replace('exactly 1 cars, each', 'exactly 1 car,');
        else t = t.replace(new RegExp(H.CARS[L] + ':\\n[\\s\\S]*?\\n\\n'), '').replace(H.AVOID[L] + ': ', H.AVOID[L] + (L ? ': araba, ' : ': cars, '));
      }
      /* kütüphaneden gelen prompt: çevre, yapıya özel ayrıntı ve fotoğraf üslubu. Işık ve mevsim yine sahneden gelir */
      const lib = where?.lib?.[L ? 'tr' : 'en'];
      if (lib) {
        t = sec(t, 'ENVIRONMENT', L, () => lib.cevre); t = before(t, 'ENVIRONMENT', L, H.DETAILS[L] + ':\n' + lib.detay); t = t.replace('\n' + H.AVOID[L] + ': ', () => '\n' + H.STYLE[L] + ':\n' + lib.uslup + '\n\n' + H.AVOID[L] + ': ' + lib.kacin + ', ');
        if (where.lib.komsu) t = t.replace(L ? 'başka bina, ' : 'other buildings, ', '');
      }
      /* görsele ve konuma göre yazılmış çevre, hazır metnin yerine geçer */
      if (where?.cevre) { t = sec(t, 'ENVIRONMENT', L, () => where.cevre); t = t.replace(L ? 'başka bina, ' : 'other buildings, ', ''); }
      if (where?.text || where?.env) {
        const o = []; if (where.text) o.push(L ? `Bina burada: ${where.text}. Bitki örtüsü, iklim, kaldırım ve sokak karakteri bu yere uygun olsun. Tanınan bir yapı, tabela ya da yazı ekleme.` : `The building stands at: ${where.text}. Keep vegetation, climate, paving and street character believable for this place. Do not add landmarks, signs or text.`);
        if (where.env) { o.push(L ? `Çevre: ${where.env}. Komşu yapılar gerçek ve ayrıntılı, ama ana binadan daha az kontrastlı olsun.` : `Surroundings: ${where.env}. Neighbouring buildings are real and detailed, only lower in contrast than the main building.`); t = t.replace(L ? ' Başka ev ya da bina yok.' : ' No other houses or buildings anywhere.', '').replace(L ? 'başka bina, ' : 'other buildings, ', ''); }
        t = before(t, 'LIGHT', L, H.LOCATION[L] + ':\n' + o.join(' '));
      }
      const time = SUN[s.t] ? s.t : 'gunduz';
      if (dull(s.w)) t = sec(t, 'LIGHT', L, () => SOFT[time][L]); else if (time !== 'gunduz') t = sec(t, 'LIGHT', L, () => SUN[time][L]);
      if (s.w) t = before(t, 'CAMERA', L, H.WEATHER[L] + ':\n' + WX[s.w][L]);
      if (s.m) t = before(t, 'CAMERA', L, H.SEASON[L] + ':\n' + GROW[s.m][L]);
      t = sec(t, 'CAMERA', L, () => camera({ ...s, corner: true }, L)); /* açı seçilmediyse görseldeki kamera aynen kalır */
      if (lib) t = sec(t, 'CAMERA', L, x => x.replace(L ? 'Sinematik ama gerçekçi renkler, geniş ışık aralığı, keskin cephe' : 'Cinematic but realistic color grading, high dynamic range, sharp facade', L ? 'Keskin cephe' : 'Sharp facade'));
    } else if (job === 'aksam') {
      const night = s.t === 'gece';
      if (night) {
        t = L ? t.replace('alacakaranlık fotoğrafına', 'gece fotoğrafına').replace('Profesyonel alacakaranlık mimari', 'Profesyonel gece mimari') : t.replace('photorealistic dusk photograph', 'photorealistic night photograph').replace('architectural twilight photography', 'architectural night photography');
        t = sec(t, 'SKY', L, () => ['Full night, about two hours after sunset. Smooth deep navy to near-black sky with a few faint thin clouds. A small, thin crescent moon, delicate and realistic in size, high in the sky to one side of the building and not touching it. Subtle and natural, not a fantasy sky.', 'Gece, gün batımından yaklaşık iki saat sonra. Koyu lacivertten siyaha yakın, pürüzsüz gökyüzü, birkaç silik ince bulut. Yüksekte, binanın yanında ve ona değmeyen, gerçekçi boyutta, ince ve küçük bir hilal. Sade ve doğal, masal gökyüzü değil.'][L]);
        t = sec(t, 'ATMOSPHERE', L, () => ['Soft, low ambient night light on the facade together with the subtle warm fixtures. The facade must stay clearly readable, with visible material texture and clean shadow detail, not crushed to black.', 'Cephede yumuşak, düşük gece ışığı ve sade sıcak aydınlatma birlikte. Cephe net okunur kalsın, malzeme dokusu görünsün, gölge ayrıntıları temiz olsun, siyaha gömülmesin.'][L]);
      }
      if (s.w) {
        t = L ? t.replace('gökyüzünü ve aydınlatmayı değiştir', 'gökyüzünü, havayı ve aydınlatmayı değiştir') : t.replace('the sky and the lighting.', 'the sky, the weather and the lighting.');
        if (dull(s.w)) { t = sec(t, 'SKY', L, () => (night ? ['Night sky covered with clouds, deep blue-grey, soft natural texture. No moon, no stars.', 'Bulutla kaplı gece gökyüzü, koyu mavi-gri, yumuşak doğal doku. Ay ve yıldız yok.'] : ['Blue hour under clouds. Deep blue-grey sky with soft natural texture and a very faint mauve glow near the horizon. No moon, no stars.', 'Bulutların altında mavi saat. Yumuşak doğal dokulu koyu mavi-gri gökyüzü, ufukta çok hafif leylak parıltısı. Ay ve yıldız yok.'])[L]); t = L ? t.replace('Ay ve aşağıda anlatılan küçük ışıklar', 'Aşağıda anlatılan hava ve küçük ışıklar') : t.replace('except the moon and the small light fixtures described below', 'except the weather and the small light fixtures described below'); }
        t = before(t, 'CAMERA', L, H.WEATHER[L] + ':\n' + WX[s.w][L]); if (wet(s.w)) t = t.replace(L ? 'ıslak yol, ' : 'wet road, ', '');
      }
      if (s.m) {
        t = L ? t.replace('günün saatini,', 'günün saatini, mevsimi,').replace('ağaçları, bitkileri, yolu ve çimi aynı tut.', 'ağaçların yerlerini, yolu ve çimi aynı tut. Yapraklar yalnızca MEVSİM bölümünde yazdığı gibi değişsin.') : t.replace('Change only the time of day,', 'Change only the time of day, the season,').replace('lens, trees, planting, road and lawn.', 'lens, tree positions, road and lawn. Foliage changes only as described under SEASON.');
        t = before(t, 'CAMERA', L, H.SEASON[L] + ':\n' + GROW[s.m][L]);
      }
      if (camSet(s)) {
        t = L ? t.replace('Kamera konumunu, kadrajı, lensi, ağaçların yerlerini, yolu ve çimi aynı tut.', 'Ağaçların yerlerini tutarlı tut. Kamera yalnızca KAMERA bölümünde yazdığı gibi değişsin.') : t.replace('Keep the same camera position, framing, lens, tree positions, road and lawn.', 'Keep tree positions consistent. Change the camera only as described under CAMERA.');
        t = L ? t.replace('Kamera konumunu, kadrajı, lensi, ağaçları, bitkileri, yolu ve çimi aynı tut.', 'Ağaçları, bitkileri, yolu ve çimi tutarlı tut. Kamera yalnızca KAMERA bölümünde yazdığı gibi değişsin.') : t.replace('Keep the same camera position, framing, lens, trees, planting, road and lawn.', 'Keep the trees, planting, road and lawn consistent. Change the camera only as described under CAMERA.');
        t = sec(t, 'CAMERA', L, () => camera(s, L, true));
      }
    } else {
      const q = res === '4K' ? '4K' : '2K'; t = L ? t.replace('2K çözünürlük', q + ' çözünürlük') : t.replace('2K resolution', q + ' resolution');
      if (s.o === 'dikey') t = L ? t.replace('16:9 yatay görsel', '9:16 dikey görsel') : t.replace('16:9 horizontal landscape image', '9:16 vertical portrait image');
      if (s.o === 'kare') t = L ? t.replace('16:9 yatay görsel', '1:1 kare görsel').replace(' Fotoğrafı kare bir tuvale yerleştirme.', '').replace('kare biçim, ', '') : t.replace('16:9 horizontal landscape image', '1:1 square image').replace(' Do not place the photo inside a square canvas.', '').replace('square format, ', '');
    }
    return t;
  }

  /* ---- seçim: yazma alanındaki komutlar. Simge komutu yazar, elle yazılan komut simgeyi yakar ---- */
  const KEYS = Object.keys(SETS), low = x => String(x).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const CMD = {
    t: { dogum: 'gündoğumu', sabah: 'sabah', gunduz: 'gündüz', batim: 'günbatımı', aksam: 'akşam', gece: 'gece' }, m: { ilkbahar: 'ilkbahar', yaz: 'yaz', sonbahar: 'sonbahar', kis: 'kış' },
    w: { acik: 'yağmursuz', bulut: 'bulutlu', yagmur: 'yağmurlu', islak: 'yağmursonrası', kar: 'karlı', sis: 'sisli' }, a: { karsi: 'karşıdan', kose: 'köşeden', alcak: 'alçaktan', drone: 'drone', kus: 'kuşbakışı' },
    d: { yakin: 'yakın', orta: 'orta', uzak: 'uzak' }, o: { yatay: 'yatay', dikey: 'dikey', kare: 'kare' }, l: { 24: '24mm', 35: '35mm', 50: '50mm', 85: '85mm' },
  };
  const FIND = Object.fromEntries(KEYS.flatMap(k => Object.entries(CMD[k]).map(([v, n]) => [low(n), [k, v]]))), GO = 'prompt oluştur';
  Object.assign(FIND, { bahar: ['m', 'ilkbahar'], yagmur: ['w', 'yagmur'], kar: ['w', 'kar'], sis: ['w', 'sis'], bulut: ['w', 'bulut'], kusbakis: ['a', 'kus'], kose: ['a', 'kose'] });
  /* metni ayırır: s seçimler, loc konum, doku, rest kalan istek */
  function parse(x) {
    const s = {}; let loc = '', doku = false, n = 0, p = 0, t = String(x || '').replace(/(^|\s)\/konum(?:\s+([^\n]*?))?(?=\s+\/[^\s\/\d]|\s+prompt oluştur|\n|$)/iu, (_, a, v) => { loc = (v || '').trim(); n++; return a; });
    t = t.replace(/(^|\s)\/([^\s\/]+)/gu, (all, a, w) => { const k = low(w).replace(/[.,;!?]+$/, ''); if (k === 'doku') { doku = true; n++; return a; } const q = /^p(\d{1,4})$/.exec(k); if (q && +q[1] >= 1 && +q[1] <= KUT.adet) { p = +q[1]; n++; return a; } const h = FIND[k]; if (!h) return all; s[h[0]] = h[1]; n++; return a; });
    return { s, loc, doku, n, p, rest: t.replace(/\s+/g, ' ').replace(/^[\s,.;]*(?:prompt(?:u|unu)?\s*)?(?:oluştur|hazırla)?[\s,.;]*$/iu, '').replace(/\bprompt oluştur\b/iu, '').trim() };
  }
  const names = s => KEYS.filter(k => s[k]).map(k => nameOf(k, s[k])), any = s => KEYS.some(k => s[k]), now = () => parse($('msg').value).s, lang = () => window.AYAR?.dil === 'tr' ? 1 : 0;
  const code = n => '/p' + String(n).padStart(4, '0'), line0 = (s, x) => [...(x.p ? [code(x.p)] : []), ...KEYS.filter(k => s[k]).map(k => '/' + CMD[k][s[k]]), ...(x.doku ? ['/doku'] : []), ...(x.loc ? ['/konum ' + x.loc] : []), x.rest || GO].join(' ');
  function put(k, v) {
    const x = parse($('msg').value), s = { ...x.s }; if (!v || s[k] === v) delete s[k]; else s[k] = v;
    window.RS.fill(any(s) || x.loc || x.doku || x.p ? line0(s, x) : x.rest); draw();
  }
  /* kütüphane numarasını yazma alanına koyar; sahne verilirse onu da */
  function pick(no, scene) { const x = parse($('msg').value); window.RS.fill(line0(scene && !any(x.s) ? scene : x.s, { ...x, p: no })); draw(); }
  /* konum: adres, koordinat ya da harita bağlantısı */
  function place(raw) {
    const x = String(raw || '').replace(/\s+/g, ' ').trim(); if (!x) return { text: '' };
    const n = v => +v.replace(',', '.'), ok = (a, b) => Math.abs(a) <= 90 && Math.abs(b) <= 180, url = /https?:\/\/\S+/i.exec(x)?.[0];
    if (url) {
      let u = url; try { u = decodeURIComponent(url); } catch { /* bozuk kodlama */ }
      const m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u) || /[?&](?:q|query|ll|center)=(?:loc:)?(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(u), nm = /\/place\/([^/@]+)/.exec(u)?.[1]?.replace(/\+/g, ' ').trim(), q = /[?&](?:q|query)=([^&]+)/.exec(u)?.[1]?.replace(/\+/g, ' ').trim(), rest = x.replace(url, '').trim();
      const t = [rest || (nm && !/^-?\d/.test(nm) ? nm : '') || (!m && q) || '', m ? `${(+m[1]).toFixed(5)}, ${(+m[2]).toFixed(5)}` : ''].filter(Boolean).join(', '); return t ? { text: t.slice(0, 200) } : { text: '', bad: true };
    }
    const c = /(-?\d{1,2}[.,]\d{2,})\s*°?\s*[NnKk]?\s*[,;\s]\s*(-?\d{1,3}[.,]\d{2,})/.exec(x); if (c && ok(n(c[1]), n(c[2]))) { const t = x.replace(c[0], '').replace(/^[\s,;°EeDd]+|[\s,;°]+$/g, ''); return { text: [t, `${n(c[1])}, ${n(c[2])}`].filter(Boolean).join(', ').slice(0, 200) }; }
    return { text: x.slice(0, 200) };
  }
  /* yazılan sözcükler simgelerin önüne geçer */
  const WORDS = { t: [['dogum', /gun dogumu/], ['batim', /gun batimi/], ['gece', /\bgece/], ['aksam', /\baksam/], ['gunduz', /\bgunduz|\bsabah/]], w: [['islak', /yagmur sonrasi|islak/], ['acik', /yagmursuz/], ['yagmur', /yagmur/], ['kar', /\bkarli\b|\bkar\b/], ['sis', /\bsisli\b|\bsis\b/], ['bulut', /bulutlu/]], m: [['ilkbahar', /ilkbahar|\bbahar/], ['sonbahar', /sonbahar/], ['yaz', /\byaz(in|lik)?\b(?! )|yaz mevsimi/], ['kis', /\bkis(in)?\b/]], a: [['drone', /\bdron/], ['kus', /kus ?bakisi/], ['kose', /\bkose/], ['alcak', /alcaktan|alcak aci/], ['karsi', /karsidan/]], d: [['yakin', /yakindan|yakin plan/], ['uzak', /uzaktan|uzak plan/]], o: [['dikey', /\bdikey/], ['kare', /\bkare\b/], ['yatay', /\byatay/]] };
  const read = (t, s) => { const o = { ...s }; for (const k in WORDS) { const h = WORDS[k].find(x => x[1].test(t)); if (h) o[k] = h[0]; } return o; };
  /* sohbetteki genel sorulara giden ek kural; sahne promptlarını program kendisi kurar */
  const rules = () => (lang() ? 'PROMPT DİLİ: Türkçe. Hangi prompt istenirse istensin Türkçe ver, kurallardaki İngilizce metinleri Türkçeye çevir.' : 'PROMPT DİLİ: İngilizce.') + '\nSohbette eski promptlar durur. Kullanıcı yeni bir zaman, mevsim, hava ya da açı isterse eskisini tekrar etme, istediğine göre yeniden yaz. PROMPT STANDARDI (prompt-master, her promptta uygula): Kendi yazdığın her prompt şu sırayla olsun: Reference image, Task, KEEP EXACTLY THE SAME, CHANGE, HOW MUCH TO CHANGE, STYLE, DONE WHEN, AVOID. Yalnızca değişeni anlat, en önemli kısıtı ilk üçte bire koy, MUST ve NEVER kullan, ölçülemeyen sıfat ve tekrar yazma, her cümle bir iş görsün. Tek kopyalanabilir blok ver, altına bir satırla hedef aracı ve neyi iyileştirdiğini yaz. Hedef araç belli değilse seçili görsel modelini kullan. En çok 3 soru sor. Gerçekçilik: SketchUp zemini, boş kütleler ve gölgeler yer tutucudur ve tamamen değişir; akşam ve gece güneş gölgesi kalmaz; cam yansıtır, süzer ve kırar; bina yeni ve temizdir.';

  let pop = null, locDraft = '';
  /* ---- simge sırası ---- */
  const hz = el('div'); hz.id = 'hz'; hz.setAttribute('role', 'toolbar'); hz.setAttribute('aria-label', 'Sahne ayarları'); const say = el('span', 'hs'); say.setAttribute('aria-live', 'polite');
  const mk = (k, [v, n, d]) => { const b = el('button'); b.type = 'button'; b.dataset.k = k; b.dataset.v = v; b.setAttribute('aria-label', n); b.innerHTML = svg(d); b.onclick = () => put(k, v); b.onpointerenter = b.onfocus = () => { say.textContent = n; say.classList.add('tip'); }; b.onpointerleave = b.onblur = () => line(); return b; };
  const TRI = '<svg class="tri" viewBox="0 0 8 8" aria-hidden="true"><path d="M2.200 1.300v5.400L6.500 4z"/></svg>', SUN0 = TIME[2][2];
  let openG = '';
  const fold = (id, label, kinds, base) => {
    const w = el('div', 'hg'), b = el('button', 'ht'), l = el('div', 'hl'), i = el('div'); b.type = 'button'; b.dataset.g = id; b.setAttribute('aria-label', label); b.setAttribute('aria-expanded', 'false'); l.append(i); kinds.forEach((k, n) => { if (n) i.append(el('i')); i.append(...SETS[k].map(x => mk(k, x))); });
    b.onclick = () => { openG = openG === id ? '' : id; draw(); }; b.onpointerenter = () => { say.textContent = label; say.classList.add('tip'); }; b.onpointerleave = () => line(); w.append(b, l);
    w.paint = s => { const on = kinds.filter(k => s[k]), o = openG === id; b.innerHTML = TRI + (on.length ? on : ['']).map(k => svg(k ? SETS[k].find(x => x[0] === s[k])[2] : base)).join(''); b.setAttribute('aria-expanded', o); b.classList.toggle('on', !!on.length); w.classList.toggle('op', o); l.inert = !o; }; return w;
  };
  const folds = [fold('zaman', 'Güneş ve zaman', ['t'], SUN0), fold('mevsim', 'Mevsim ve hava', ['m', 'w'], LEAF)];
  hz.append(...folds, say); const off = el('button', 'hx'); off.type = 'button'; off.title = 'Seçimleri temizle'; off.setAttribute('aria-label', 'Seçimleri temizle'); off.innerHTML = svg('M7 7l10 10M17 7L7 17'); off.onclick = () => { const x = parse($('msg').value); window.RS.fill(x.rest); draw(); }; hz.append(off);
  $('chat').prepend(hz);
  const kam = el('button'); kam.type = 'button'; kam.id = 'kam'; kam.title = 'Kamera'; kam.setAttribute('aria-label', 'Kamera'); kam.setAttribute('aria-haspopup', 'dialog'); kam.setAttribute('aria-expanded', 'false'); kam.innerHTML = `<svg ${NS}><path d="M4.500 8h3l1.500-2.500h6L16.500 8h3A1.500 1.500 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500v-8A1.500 1.500 0 0 1 4.500 8z"/><circle cx="12" cy="13.200" r="3.300"/></svg>`; $('clip').after(kam);
  const kon = el('button'); kon.type = 'button'; kon.id = 'kon'; kon.title = 'Konum'; kon.setAttribute('aria-label', 'Konum'); kon.setAttribute('aria-haspopup', 'dialog'); kon.setAttribute('aria-expanded', 'false'); kon.innerHTML = svg('M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0 1 13 0c0 5.300-6.500 11-6.500 11zM12 7.700a2.400 2.400 0 1 0 0 4.800a2.400 2.400 0 1 0 0-4.800'); kam.after(kon);
  const line = () => { say.classList.remove('tip'); say.textContent = ''; };
  function draw() {
    const s = now(); for (const f of folds) f.paint(s); for (const b of hz.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', s[b.dataset.k] === b.dataset.v); if (!say.classList.contains('tip')) line(); off.hidden = !parse($('msg').value).n; kam.classList.toggle('on', camSet(s)); kon.classList.toggle('on', !!(window.RS?.pid ? window.RS.proj?.loc : locDraft));
    if (!/^Dinliyorum/.test($('msg').placeholder)) $('msg').placeholder = (window.AI?.to || "Claude'a") + (innerWidth < 640 ? ' yaz' : ' yaz, hazır istekler için /'); if (pop?.by === kam) paint();
  }

  /* ---- kamera penceresi ---- */
  const shut = f => { if (!pop) return; const b = pop.by; pop.remove(); pop = null; b.setAttribute('aria-expanded', 'false'); if (f) b.focus(); };
  function paint() {
    const s = now(); for (const b of pop.querySelectorAll('[data-k]')) b.setAttribute('aria-checked', (s[b.dataset.k] || '') === b.dataset.v);
    /* yandan görünüş: kameranın yüksekliği, uzaklığı ve görüş açısı */
    const y = { alcak: 78, drone: 36, kus: 13 }[s.a] ?? 70, x = ({ yakin: 128, uzak: 34 }[s.d] ?? 82) + (s.a === 'kus' ? 34 : 0), ang = Math.atan2(54 - y, 214 - x), f = Math.atan(12 / +(s.l || 35)), len = 236 - x, p = k => `${(x + Math.cos(ang + k) * len / Math.cos(ang)).toFixed(1)},${(y + Math.sin(ang + k) * len / Math.cos(ang)).toFixed(1)}`, q = pop.querySelector('svg.kv'), r = { dikey: [18, 32], kare: [26, 26] }[s.o] || [40, 22.500];
    q.querySelector('.cn').setAttribute('points', `${x},${y} ${p(-f)} ${p(f)}`); q.querySelector('.cm').setAttribute('transform', `translate(${x} ${y}) rotate(${(ang * 180 / Math.PI).toFixed(1)})`); q.querySelector('.sd').style.opacity = s.a === 'kose' ? 1 : 0; const fr = q.querySelector('.fr'); fr.setAttribute('width', r[0]); fr.setAttribute('height', r[1]); fr.setAttribute('x', 318 - r[0] / 2); fr.setAttribute('y', 54 - r[1] / 2);
  }
  kam.onclick = () => {
    if (pop?.by === kam) return shut(true); shut(); pop = el('div', 'mpk kp2'); pop.by = kam; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Kamera');
    pop.innerHTML = `<svg class="kv" viewBox="0 0 346 90" aria-hidden="true"><defs><linearGradient id="kvg" x1="0" x2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient><clipPath id="kvc"><path d="M0 0H292V82H0z"/></clipPath></defs><path class="gr" d="M8 82H292"/><rect class="fr" rx="1.500"/><g class="bl"><path class="sd" d="M246 26l20 7v49h-20z"/><path d="M202 26h44v56h-44z"/><path class="wn" d="M209 34h10v7h-10zM229 34h10v7h-10zM209 47h10v7h-10zM229 47h10v7h-10zM209 60h10v7h-10zM229 60h10v7h-10zM218 72h12v10h-12z"/></g><g clip-path="url(#kvc)"><polygon class="cn" fill="url(#kvg)"/></g><g class="cm"><rect x="-13" y="-5" width="13" height="10" rx="2"/><path d="M0-3l5-2v10l-5-2z"/></g></svg>`;
    for (const [k, t, a] of [['a', 'Açı', [['', 'Aynı'], ...ANGLE]], ['d', 'Uzaklık', [['', 'Aynı'], ...DIST]], ['o', 'Kadraj', FRAME], ['l', 'Lens', LENS]]) {
      const g = el('div', 'kr2'), w = el('div'); w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', t); g.append(el('span', '', t), w);
      for (const [v, n] of a) { const b = el('button', '', n); b.type = 'button'; b.dataset.k = k; b.dataset.v = v; b.setAttribute('role', 'radio'); b.onclick = () => put(k, v); w.append(b); } pop.append(g);
    }
    document.body.append(pop); paint(); const c = $('chat').getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(c.left, innerWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = Math.max(46, c.top - pop.offsetHeight - 8) + 'px'; pop.style.transformOrigin = '0 100%'; kam.setAttribute('aria-expanded', 'true'); dispatchEvent(new Event('ayarcam')); pop.querySelector('[aria-checked=true]')?.focus({ preventScroll: true });
    pop.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return shut(true); } const G = [...pop.querySelectorAll('.kr2>div')], g = G.findIndex(x => x.contains(document.activeElement)), l = g < 0 ? [] : [...G[g].children], i = l.indexOf(document.activeElement), h = { ArrowRight: 1, ArrowLeft: -1 }[e.key], v = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (h && i >= 0) { e.preventDefault(); l[(i + h + l.length) % l.length].focus(); } if (v && g >= 0) { e.preventDefault(); const n = G[(g + v + G.length) % G.length]; n.children[Math.min(i, n.children.length - 1)].focus(); } };
  };
  document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target) && !pop.by.contains(e.target)) shut(); }, true); let lastW = innerWidth; addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; shut(); } });

  /* ---- konum penceresi ---- */
  const setLoc = async v => { if (window.RS.pid) await window.RS.db.doc('projects/' + window.RS.pid).update({ loc: v }); else locDraft = v; draw(); };
  kon.onclick = () => {
    if (pop?.by === kon) return shut(true); shut(); pop = el('div', 'mpk kp3'); pop.by = kon; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Konum');
    const f = el('form'), l = el('label', '', 'Konum'), i = el('input'), h = el('p'), g = el('div', 'kb'), a = el('a', 'lnk', 'Haritada gör'), d = el('button', '', 'Temizle'), ok = el('button', 'main', 'Kaydet');
    i.id = 'konum'; l.htmlFor = 'konum'; i.maxLength = 600; i.autocomplete = 'off'; i.placeholder = 'Adres, 40.8772, 29.2351 ya da harita bağlantısı'; i.value = (window.RS.pid ? window.RS.proj?.loc : locDraft) || ''; h.setAttribute('role', 'status'); a.target = '_blank'; a.rel = 'noopener'; d.type = 'button'; ok.type = 'submit';
    const see = () => { const p = place(i.value); h.textContent = p.bad ? 'Bu kısa bağlantının içinde yer bilgisi yok. Adresi ya da koordinatı yaz.' : p.text ? 'Prompta girecek: ' + p.text : 'Bitki örtüsü, iklim ve sokak karakteri bu yere göre yazılır.'; a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.text || ''); a.hidden = !p.text; d.hidden = !i.value; return p; };
    i.oninput = see; const save = async v => { try { await setLoc(v); shut(true); if (!v || !window.EK.resume()) window.RS.note(v ? 'Konum kaydedildi. Sonraki promptlara girecek.' : 'Konum kaldırıldı.'); } catch (e) { console.error(e); window.RS.note('Kaydedilemedi. Yeniden dene.'); } };
    f.onsubmit = e => { e.preventDefault(); if (!see().bad) save(i.value.trim()); }; d.onclick = () => save(''); g.append(a, d, ok); f.append(l, i, h, g); pop.append(f); see();
    pop.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(true); } };
    document.body.append(pop); const c = $('chat').getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(c.left, innerWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = Math.max(46, c.top - pop.offsetHeight - 8) + 'px'; kon.setAttribute('aria-expanded', 'true'); dispatchEvent(new Event('ayarcam')); i.focus({ preventScroll: true });
  };
  /* proje yokken yazılan konum, açılan projeye geçer */
  async function adopt(to, loc) { const v = loc || locDraft; locDraft = ''; if (v) await window.RS.db.doc('projects/' + to).update({ loc: v }); return v; }
  const LIST = [...['t', 'm', 'w', 'a', 'd', 'o', 'l'].flatMap(k => Object.entries(CMD[k]).map(([v, n]) => ({ n, k, v, t: nameOf(k, v) })))];

  window.SAHNE = { pick, fold: () => { openG = ''; draw(); }, build, parse, place, put, LIST, read, get: now, any, names, lang, rules, draw, adopt, open: () => pop?.by === kam || kam.click(), konum: () => pop?.by === kon || kon.click(), camSet };
  draw();
})();
