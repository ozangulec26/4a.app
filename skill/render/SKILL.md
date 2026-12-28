---
name: "render"
description: "Kısayol. Yalnızca kullanıcı /render yazdığında kullan; Render Stüdyosu'nu (4a.render) sohbette açar, istenirse mimari-render-prompt skill'iyle prompt hazırlar."
---

# Render kısayolu

## 1. Önce stüdyoyu aç

`/render` yazılınca ilk iş, başka bir şey sormadan Render Stüdyosu (4a.render) artifact'ini aç: slug `196ec652-b405-4133-9f2c-1e0e8a79004b`, bağlantı https://claude.ai/artifact/499n2KikEY2SKvYhJmWnaN

- Artifact açma aracını (`open_artifact`) bu slug ile çağır. Araç yüklü değilse önce araç aramasıyla yükle.
- Araç yoksa ya da açılmazsa bağlantıyı ver ve bunu söyle.
- Yeni artifact oluşturma, sayfanın dosyalarını değiştirme.

Yalnızca `/render` yazıldıysa ve görsel eklenmediyse burada dur. Tek cümleyle açıldığını söyle.

## 2. Yanında bir şey yazıldıysa

`mimari-render-prompt` skill'ini yükle ve onun kurallarına uy. Prompt metinleri oradadır. O skill bulunamazsa bunu söyle, prompt'u uydurma.

- `/render` ve ekli SketchUp görseli: gündüz prompt'unu hazırla.
- `/render gündüz`, `/render akşam`, `/render doku`: ilgili prompt. Akşam ve doku, bitmiş render içindir.
- `/render başla`: "SketchUp'tan başla" akışı.

Komuttan sonra yazılan zaman, hava, mevsim, kamera ve çevre bilgisini prompt'a ekle. Örnek: `/render gün batımı, yağmurlu, sonbahar, drone`.

Arabaları sorma. 3D görselde hangi arabalar varsa sayısı, modeli, rengi ve yeriyle onları kullan.

Görsel gerekiyorsa ve eklenmemişse iste. Çevre belirtilmemişse skill'deki varsayılanı kullan ve bunu tek cümleyle söyle.
