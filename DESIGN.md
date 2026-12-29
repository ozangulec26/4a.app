# 4a.render tasarım sistemi

Kullanıcının seçtiği görünüm: koyu, bulanık sıvı cam. Yenilemede korunur, yalnızca o isterse değişir.

## Zemin ve yüzey

- Zemin, ayarlanabilir yavaş bir aurora. Renkler Ayarlar, Görünüm'den gelir.
- Yan menü ve üst bar bulanık cam. Açılan pencereler `--k` zemin, `--k-blur` bulanıklık ve `--rim` ince kenar kullanır. Bulanıklık burada süs değil: aurora üstünde yazıyı okutur.
- Kutu içinde kutu yok, sert dikdörtgen yok. Gruplar boşlukla ve ince çizgiyle ayrılır.
- Üst kapsayıcının `opacity` değeri oynatılmaz, alttaki bulanıklığı bozar. Açılışlar `transform` ile yapılır (`mpk`).

## Yazı

- Başlık ve gövde kullanıcı seçimidir (`--serif`, `--w`). Varsayılan: Fraunces ve Bricolage Grotesque.
- Gövde 14-16 px, ikincil 12.5 px, en küçük 12 px. Küçük yazıda beyazın saydamlığı en az .62.
- Degrade yazı yok.

## Renk

- Yazı beyaz ve saydam tonları. Birincil düğme beyaz zemin, `#0d0f14` yazı. Yeşil nokta yalnızca bağlantı durumudur.

## Simge ve dokunma

- Tek çizgi SVG, 1.7-1.9 kalınlık, 17-21 px. Emoji ve hazır karakter simge yerine kullanılmaz.
- Dokunmatik ekranda alan en az 44 x 44 px, simge küçük kalır.

## Hareket

- 120-300 ms, üstel yavaşlama (`cubic-bezier(.16,1,.3,1)`), sıçrama yok. `prefers-reduced-motion` açıksa hareket kapanır.

## Odak

- 1.5 px beyaz çizgi. Yan menü ve bar dahil her düğmede görünür.
