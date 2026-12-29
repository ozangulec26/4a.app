<p align="center"><img src="docs/aurora.gif" alt="4a.app: Claude ile mimari çizim, D5 Arco ile render" width="100%"></p>

**4a.render**, mimarların 3D modelden bitmiş görsele giden yolunu tek pencerede toplayan bir masaüstü programıdır. Çizimi ve mimari dili **Claude** yürütür, görsel motoru **D5 Arco**'dur. Mac ve Windows'ta çalışır, arayüzü Türkçedir.

> Bu depo erken sürümdür. Bugün neyin çalıştığı ve neyin planlandığı aşağıda ayrı ayrı yazılıdır.

<p align="center"><img src="docs/ekran.jpg" alt="4a.render: günbatımında bir ev, sohbet ve proje listesi" width="92%"></p>

<p align="center"><img src="docs/ev-uc-hal.jpg" alt="Aynı ev: ham model, gündüz ve günbatımı" width="92%"><br><sub>Aynı ev: ham model, gündüz, günbatımı. Örnek görseldir: geometrisi Three.js koduyla kuruldu, ışığı Blender Cycles ile hesaplandı (<code>scripts/ev/</code>).</sub></p>

## Neden var?

Bir binanın render'ını almak için genelde dört beş program arasında gidip gelinir. Model SketchUp'ta durur, prompt bir sohbette yazılır, görsel başka yerde üretilir, sonuç bir klasörde kaybolur. Birkaç gün sonra hangi görselin hangi prompt'tan çıktığını kimse hatırlamaz.

Daha önemlisi, yapay zekâ ile alınan render'larda bina sessizce değişir: bir kat eklenir, pencere aralığı kayar, tuğlanın rengi döner. Mimar için bu güzel bir görsel değil, yanlış bir görseldir.

4a.render bu iki sorunu çözmek için yapılıyor. Projenin bütün görselleri ve konuşmaları bir arada durur, her çıktı referans modelle yan yana karşılaştırılır. Temel kural basittir: **bina değişmez, yalnızca ışığı, malzemesi ve atmosferi gerçeğe yaklaşır.**

## Claude, ChatGPT/Codex ve Antigravity içinde

Program bu üç uygulamanın içine kurulur. Stüdyo tarayıcıda açılır, soruları o uygulamadaki yapay zekâ senin kendi hesabınla yanıtlar. **API anahtarı gerekmez.** Node 20 ya da üstü yeterlidir.

```bash
git clone https://github.com/ozangulec26/4a.app
cd 4a.app
node kur.js          # bilgisayardaki uygulamaları bulur ve hepsine kurar
node kur.js kaldir   # kaldırır
```

Komut satırı kullanmak istemezsen klasörü uygulamada aç ve "bunu kur" yaz, `AGENTS.md` ona yolu gösterir. Kurulumdan sonra uygulamayı yeniden başlat ve **"4a.render'ı aç"** yaz.

| Uygulama | Ne eklenir | Elle kurmak istersen |
| --- | --- | --- |
| Claude Code | Araçlar ve skill | `/plugin marketplace add ozangulec26/4a.app`, sonra `/plugin install 4a-render@4a-app` |
| ChatGPT / Codex | `~/.codex/config.toml` ve skill | `codex mcp add 4a-render -- node KLASÖR/mcp/sunucu.js` |
| Antigravity | `~/.gemini/config/mcp_config.json` ve skill | MCP Servers, View raw config içine aynı komutu ekle |

- **Ad:** sol altta kullanan kişinin adı yazar. Uygulama adını biliyorsa o verilir. Bilmiyorsa Claude'da `claude auth status` komutunun söylediği ad, ötekilerde git ya da bilgisayar kullanıcı adı görünür. Ayarlar, Hesaplar sayfasından değişir.
- **Gizlilik:** stüdyo yalnızca bu bilgisayardan ve tek seferlik anahtarla açılır. Uygulamaların oturum ya da anahtar dosyaları okunmaz. Projeler `~/.4a-render` klasöründe durur, masaüstü programınınkinden ayrıdır.
- Uygulama dinlemeyi bırakırsa ona "4a.render'ı dinle" yaz.

## Web sürümü

Masaüstündeki stüdyonun aynısı Claude içinde artifact olarak da çalışır. Yanıtları kullanıcının kendi Claude planı verir, API anahtarı gerekmez. Telefonda da açılır.

- Kaynak tektir: `renderer/` klasörü hem masaüstünde hem webde kullanılır. `renderer/web.js` bilgisayara özel kısımların yerini tutar.
- Kurmak için `renderer/` içindeki dosyalar bir Claude artifact'ine yüklenir ve `db`, `assets`, `downloads`, `sample` (görselli) yetkileri açılır. Claude dışında bir sitede sohbet ve kayıt çalışmaz.
- ChatGPT, Gemini ve D5 oturumu yalnızca masaüstü sürümündedir.
- `skill/` klasöründe Claude skill'leri var: `/render` yazınca stüdyo sohbette açılır.

## Hızlı kullanım

- **Sahne simgeleri:** yazma alanının sol üstündeki güneş ve mevsim simgelerinden zaman, mevsim ve hava seçilir, seçim prompta girer.
- **Komutlar:** simgeler yazma alanına komut yazar, örneğin `/akşam /ilkbahar prompt oluştur`. Aynı komutlar elle de yazılır: `/gündoğumu /sabah /gündüz /günbatımı /akşam /gece`, `/ilkbahar /yaz /sonbahar /kış`, `/yağmursuz /bulutlu /yağmurlu /yağmursonrası /karlı /sisli`, `/drone /kuşbakışı /dikey /50mm`. Yanına yazdığın ek istek prompta işlenir.
- **Prompt kütüphanesi:** 1248 ayrıntılı prompt. 26 yapı türü, 16 çevre ve 6 fotoğraf üslubu için ayrı yazılmış metinlerin birbirine uyan eşleşmelerinden oluşur (208 yapı ve çevre eşleşmesi × 6 üslup). Metinler saat, mevsim ve hava söylemez, bunlar seçiminden eklenir. Görselden okunan türe göre uygun olan kendiliğinden seçilir; kitap simgesinden ya da `/p0259` gibi numarayla da seçilir. Masaüstünde `renderer/kutuphane/`, web sürümünde artifact veritabanındadır. Kaynak: `scripts/kutuphane/`, yeniden üretmek için `node scripts/kutuphane/uret.js`.
- **Prompt standardı:** her prompt [prompt-master](https://github.com/nidhinjs/prompt-master) (Nidhin Joseph Nelson, MIT) kalıbıyla kurulur: referans görsel, görev, aynen kalacaklar, değişecekler, ne kadar değişeceği, üslup, bitiş koşulu, kaçınılacaklar. Skill `.agents/skills/prompt-master/` içinde, lisansıyla birlikte olduğu gibi durur.
- **Gerçekçilik:** değişecekler listesinde gölge, cam, aydınlatma, yeni bina durumu ve yer tutucu zemin hep tarif edilir. Ham SketchUp görseli etiketine bakılmadan tanınır. Konum yoksa sorulur; yapay zekâ bağlıysa çevre, görseldeki yerleşime ve konuma göre yazılır.
- **Tasarım standardı:** arayüz [impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0) ile denetlenir. Kararlar `PRODUCT.md` ve `DESIGN.md` içinde, skill `.agents/skills/impeccable/` içinde lisansıyla durur. Denetim: `npm run tasarim`. Skill'in bazı komutları ilk kullanımda kendi motorunu impeccable'ın sayfasından indirir.
- **Konum:** adres, koordinat ya da harita bağlantısı. `/konum Kartal sahil` diye de yazılır.
- **Kamera:** açı, uzaklık, kadraj ve lens. Karşıdan, köşeden, alçaktan, drone, kuşbakışı.
- **Prompt dili:** varsayılan İngilizce, Ayarlar, Render sayfasından Türkçe yapılabilir.
- **API anahtarı olmadan:** gündüz, akşam ve doku promptları programın içindeki denenmiş metinlerden hazırlanır. Kat, malzeme ve araba bilgisini bir kez girersin. Diğer sorular için **Claude'da sor** düğmesi isteği kopyalar ve claude.ai'yi açar.
- **Ara (⌘K / Ctrl K):** proje, eski prompt, görsel ve ayar tek kutudan bulunur. Eski bir promptun üstünde Enter onu kopyalar.
- **Değişenler:** yeni promptun bir öncekinden farkı renkli görünür.
- **Hazır istekler:** yazma alanına `/` yaz. Kendi isteklerini Ayarlar, Render sayfasından ekleyebilirsin.
- **Karşılaştırma:** projedeki herhangi iki görsel yan yana gelir, sonuç tek görsel olarak iner.
- **Yakınlaştırma:** büyük görselde çift tık, iki parmak ya da `+` ve `-` tuşları.

## Nasıl çalışır?

| Adım | Kim yapar | Ne olur |
| --- | --- | --- |
| 1. Model | Sen ve Claude | Binanın 3D modeli hazırlanır, görünüş alınır ve projeye referans olarak eklenir. |
| 2. Okuma | Claude | Görseldeki kat sayısını, malzemeleri, renkleri, korkulukları ve arabaları okur. |
| 3. Prompt | Claude | Binayı koruyan, ışığı ve çevreyi tarif eden İngilizce prompt'u tek parça yazar. |
| 4. Render | D5 Arco | Prompt ve referansla gündüz, akşam ya da doku iyileştirme görselini üretir. |
| 5. Kontrol | Sen ve Claude | Sonuç referansın üstüne kaydırıcıyla bindirilir, farklar tek tek söylenir. |

### Claude: mimari çizim ve dil

Claude projenin mimari aklıdır. Eklediğin görsele bakar, binayı tarif eder ve denenmiş bir prompt düzenini o binaya göre doldurur. Gündüz, akşam ve doku iyileştirme için ayrı kurallar bilir. Çıktıyı referansla karşılaştırıp kat, pencere, çatı, korkuluk, malzeme ve oran farklarını yazar, düzeltme cümlesini verir.

Hedef bunun ötesi: 3D çizimin kendisini de Claude ile birlikte yapmak. Kütle, kat düzeni ve cephe kararlarının konuşarak modele dönüşmesi yol haritasının merkezinde duruyor.

### D5 Arco: görsel motoru

D5 Arco, D5'in yapay zekâ tasarım aracıdır ve bu programda render motoru olarak konumlanır. Fotogerçekçi ışığı, malzemeyi ve çevreyi o üretir. Model (Seedream, Nano Banana, GPT Image) ve çözünürlük seçimi proje başına saklanır, böylece aynı binanın bütün açıları aynı ayarla alınır.

## Bugün çalışanlar

- **Projeler:** ad, çevre, konum, iş adımı ve sohbet geçmişi
- **Görseller:** sürükle bırak, kopyala yapıştır, büyütme, indirme
- **Karşılaştırma:** referans ile çıktı arasında kaydırıcı
- **Sohbet:** Claude, ChatGPT ya da Gemini ile, kendi API anahtarınla ve görselleri okuyarak. Gemini API'sinin kart istemeyen ücretsiz bir katmanı var. Anahtar yoksa gündüz, akşam ve doku promptları yine programın içinde hazırlanır
- **Ayarlar:** hesaplar, görünüm, yazı tipleri, cam ve hareket, render varsayılanları, önbellek dökümü, yedek alma, kısayollar ve güncelleme tek pencerede
- **Hesaplar:** sol alttaki hesap düğmesinden Claude ve D5 Arco için giriş ve çıkış
- **Görünüm:** sekiz canlı zemin (Aurora dahil), on renk takımı, ışığı kıran cam yüzeyler ve hareket bulanıklığı

## Yol haritası

- [ ] D5 Arco'ya programın içinden görsel ve prompt gönderme, sonucu projeye geri alma
- [ ] Claude ile konuşarak 3D kütle ve cephe çizimi
- [ ] SketchUp'tan görünüşü tek tuşla alma
- [ ] Aynı projeyi iki bilgisayarda kullanma
- [ ] İmzalı kurulum dosyaları

D5 girişi şu an D5'in kendi sayfasını programın içinde açar. D5 Arco'nun dışarıya açık bir bağlantı arayüzü bulunana kadar görseller elle taşınır.

## Kurulum

Henüz yayımlanmış bir sürüm yok. Kurulum dosyaları şimdilik [Actions, Kurulum dosyaları](https://github.com/ozangulec26/4a.app/actions/workflows/kurulum.yml) sayfasındadır: en üstteki yeşil çalışmayı aç, alttaki `4a-render-mac` ya da `4a-render-windows` paketini indir (GitHub oturumu gerekir). `v…` etiketi gönderildiğinde dosyalar [Releases](https://github.com/ozangulec26/4a.app/releases) sayfasına da eklenir.

| Bilgisayar | Dosya |
| --- | --- |
| Mac, Apple çipli (M1 ve sonrası) | `4a.render-…-arm64.dmg` |
| Mac, Intel | `4a.render-…-x64.dmg` |
| Windows 10 ve 11 | `4a.render-…-x64.exe` |

Dosyalar henüz ücretli geliştirici sertifikasıyla imzalı değil, bu yüzden ilk açılışta uyarı çıkar. **Mac:** programı açmayı dene, sonra Sistem Ayarları, Gizlilik ve Güvenlik bölümünde "Yine de Aç"a bas. **Windows:** "Ek bilgi", ardından "Yine de çalıştır".

Program her açılışta Releases sayfasındaki son sürüme bakar. Yeni sürüm varsa arka planda indirir, dosyanın özetini doğrular ve kurar; istersen üst bardan hemen, istersen bir sonraki açılışta.

## Hesaplar ve gizlilik

- **Claude, ChatGPT ve Gemini** API anahtarıyla bağlanır: [Claude Console](https://platform.claude.com/settings/keys), [OpenAI](https://platform.openai.com/api-keys), [Google AI Studio](https://aistudio.google.com/apikey). Claude ve OpenAI kullandıkça ücretlenir ve aboneliklerden ayrıdır. Gemini'nin ücretsiz katmanında gönderilenleri Google ürünlerini geliştirmek için kullanabilir.
- Son giriş yapılan hesap yanıtları verir. Birden çok hesap bağlıysa Ayarlar, Hesaplar sayfasından seçilir.
- Anahtar yalnızca senin bilgisayarında, işletim sisteminin anahtar kasasıyla şifrelenerek saklanır. Sohbete, projelere veya bu depoya yazılmaz.
- **D5** şifreni programa değil, D5'in kendi sayfasına girersin. Program şifreyi görmez.
- Projeler ve görseller bilgisayarında kalır. Yalnızca mesaj gönderdiğinde o sohbet, seçili görsel ve referans görsel, yanıtları veren hesabın şirketine (Anthropic, OpenAI ya da Google) gider.

## Geliştirme

```bash
npm install
npm run font     # başlık fontunu Fontshare'den indirir
npm start
npm test
npm run dist:mac # Mac'te dmg
npm run dist:win # Windows'ta exe
```

`v1.0.0` gibi bir etiket gönderildiğinde GitHub Actions dmg ve exe dosyalarını üretip Releases sayfasına ekler.

| Yer | İçerik |
| --- | --- |
| `src/` | Electron ana süreci, kayıtlar, Claude API bağlantısı |
| `renderer/index.html` | Arayüz, zeminler ve cam efektleri |
| `renderer/bridge.js` | Arayüzü bilgisayardaki kayıtlara bağlayan katman |
| `renderer/account.js` | Hesap paneli |
| `renderer/sahne.js` | Sahne komutları, prompt kurma, konum ve kamera |
| `renderer/ekler.js` | Kütüphane, görselden okuma, çevre yazma, arama |
| `renderer/kutuphane/` | 1248 prompt, `scripts/kutuphane/` üretir |
| `mcp/`, `kur.js` | Claude Code, Codex ve Antigravity bağlantısı |
| `skill/`, `.agents/skills/` | Skill'ler |
| `scripts/ev/` | README'deki evin Three.js sahnesi |

## Lisanslar

Başlıklarda [Melodrama](https://www.fontshare.com/fonts/melodrama) (ITF Free Font License), metinlerde Source Serif 4 (SIL OFL) kullanılır. Melodrama'nın lisansı font dosyasının depoda paylaşılmasına izin vermediği için derleme sırasında indirilir.

Bu proje bağımsızdır; Anthropic veya D5 ile bir bağlantısı ya da onların onayı yoktur. Claude, Anthropic'in; D5 Render ve D5 Arco, D5'in markasıdır.
