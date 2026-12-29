---
name: 4a-render
description: 4a.render mimari render stüdyosunu açar ve yanıtlar. Kullanıcı "/render", "4a.render'ı aç", "stüdyoyu aç" dediğinde ya da SketchUp görselinden gündüz, akşam, gece veya doku render promptu istediğinde kullan.
---

# 4a.render

Her promptta standart `prompt-master` skill'idir. `prompt_hazirla` ve stüdyo bu standardı kendiliğinden uygular. Promptu kendin yazacaksan önce `prompt-master` skill'ini oku; görsel düzenlemede Template J geçerlidir ve sıra şudur: Reference image, Task, KEEP EXACTLY THE SAME, CHANGE, HOW MUCH TO CHANGE, STYLE, DONE WHEN, AVOID.

Araçlar `4a-render` MCP sunucusundan gelir. Araçlar yoksa program klasöründe `node kur.js` çalıştırılmasını ve uygulamanın yeniden başlatılmasını iste.

## Stüdyoyu açmak

1. `studyo_ac` çağır. Kullanıcının adını biliyorsan `ad` olarak ver, sol altta o görünür. Bilmiyorsan boş bırak. Oturum, anahtar ya da çerez dosyası okuma.
2. `studyo_bekle` ile dinle. Soru gelince içindeki kuralları, sohbeti ve görselleri oku, yanıtı sen yaz.
3. `studyo_yanitla` ile gönder, hemen ardından yeniden `studyo_bekle` çağır.
4. "Yeni soru yok" gelirse yeniden bekle. "Pencere kapalı" gelirse ya da kullanıcı durdurursa bırak.

Soru yalnızca JSON, yalnızca tek sözcük ya da tek kod bloğu istiyorsa tam onu gönder, başına ve sonuna açıklama ekleme.

## Pencere açmadan prompt

1. Görsele bak: kat sayısı, her malzemenin rengi ve yeri, arabalar, köşeden mi görünüyor.
2. Zemini düz yeşil, komşuları boş kütle olan görsel ham modeldir: `bitmis_gunduz` false kalır.
3. Konumu bilmiyorsan bir kez sor. Çevreyi görseldeki yerleşime göre bölge bölge kendin yaz: ön plan, sol, sağ, arka, ufuk. Saat, mevsim ve hava yazma, emin olmadığın bir şeyi o yere özgüymüş gibi yazma.
4. İstersen `kutuphane_ara` ile uygun numarayı bul, sonra `prompt_hazirla` çağır ve promptu değiştirmeden tek kod bloğunda ver.
