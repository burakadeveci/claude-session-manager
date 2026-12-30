# Claude Code için Oturum Yöneticisi

*[English](README.md)*

[Claude Code](https://claude.com/claude-code) oturumlarını listeleyen küçük bir masaüstü uygulaması (Windows, macOS, Linux). Oturumlarını bulur, okur, sürdürür, yeniden adlandırır, temizler, klasörlere ayırır ve birlikte çalıştırırsın.

> **Kurulu ve giriş yapılmış [Claude Code](https://code.claude.com/docs/en/setup) gerekir.** Uygulama onun oturumlarını okur ve sohbeti onun üzerinden yapar. Claude masaüstü uygulaması gerekmez.

![Birbirine bağlı üç uydurma sohbetin olduğu klasör](docs/screenshot.png)

- **Bul:** Başlıklarda ve bütün konuşmaların içinde ara; tarihe, boyuta ya da uzunluğa göre sırala; açık, boş ve eski oturumları süz.
- **Oku:** Konuşmanın tamamı, tabloları ve kodlarıyla.
- **Sürdür:** Mesaj yaz, cevap aynı pencerede aksın ve aynı oturuma kaydedilsin. Claude dosya değiştirmek ya da komut çalıştırmak isterse **İzin ver / Reddet** diye sorar. İstersen tek tıkla terminalde devam et.
- **Klasörler:** Oturumları klasörlere sürükle. Dosyaların yeri değişmez.
- **Sohbetleri konuştur:** Aynı klasördeki ya da eşleştirdiğin sohbetler birbirinden iş isteyebilir ve birbirine not bırakabilir. Ayrıntısı aşağıda.
- **Temizle:** Oturumları yeniden adlandır, tek tek ya da topluca sil. Silinenler Geri Dönüşüm Kutusu'na gider; terminalde açık olan oturuma dokunulmaz.
- **Ayarlar:** Açık veya koyu tema, istediğin renk, Türkçe veya İngilizce.

## Kurulum

Claude Code (yukarıya bak) ve pencere için Microsoft Edge, Chrome, Brave ya da Chromium gerekir. Windows'ta Edge hazır gelir. **Node.js kurulumla birlikte gelir:** Bilgisayarında Node.js 20.11 veya üstü yoksa kurulum resmi sürümü nodejs.org'dan indirir, doğrular ve yalnız uygulamanın klasöründe tutar. Sistemindeki başka bir şey değişmez, yönetici izni gerekmez.

1. Bu depoyu indir: **Code → Download ZIP**, sonra zip'ten çıkar.
2. Kurulumu çalıştır:
   - **Windows 10 veya 11:** `install.cmd` dosyasına çift tıkla. Windows bilinmeyen yayımcı uyarısı verirse sebebi betiğin imzasız olmasıdır; istersen önce `install.ps1` dosyasını oku.
   - **macOS veya Linux:** Klasörde bir terminal açıp `sh install.sh` çalıştır.
3. **Oturum Yöneticisi**'ni masaüstünden ya da uygulamalarından aç.

İndirdiğin klasörü sonra silebilirsin. Güncellemek için yeniden indirip kurulumu tekrar çalıştır. Kaldırmak için `uninstall.cmd` ya da `sh uninstall.sh` çalıştır; oturumların kalır.

Uygulama Windows'ta geliştirildi. macOS ve Linux'ta otomatik test ediliyor ama henüz az kişi kullandı; bir sorun görürsen issue aç.

## Birlikte çalışan sohbetler

Bir projenin sohbetlerini aynı klasöre koy: örneğin bir yönetici, bir araştırmacı ve bir yazar, ya da bir backend ve bir frontend. Klasör sayfasında her birine kısa bir **rol** yaz. Sonra yöneticiye her zamanki gibi iş ver. Yalnız iki sohbeti bağlamak için birini açıp **Eşleştir**'e bas.

- **Mesaj:** Bir sohbet diğerinden bir şey ister. O sohbet çalışır, cevabı kendiliğinden geri gider. Birkaç sohbete sorulduysa cevaplar birlikte döner.
- **Not:** Bir sohbet neyi bitirdiğini ya da kararlaştırdığını kısaca yazar. Kimseyi çalıştırmaz; diğerleri sıradaki işlerinin başında okur. Her sohbetin iş bitince mi, yalnız sorulunca mı haber vereceğini ya da hiç vermeyeceğini sen seçersin.
- **Söz sende:** Başka sohbetten gelen mesaj senin emrin sayılmaz, izin soruları yine sana gelir; başka sohbetin başlattığı işler dosya düzenlemesi için bile hep sorar. Bir işte 10 otomatik mesajdan sonra (değiştirebilirsin) uygulama durup sana sorar. **Hepsini durdur** her şeyi bitirir.
- Aynı proje klasöründe çalışan sohbetler sırayla çalışır, birbirinin dosyasını ezmez. Araştırma gibi dosya değiştirmeyen işlerde aynı anda çalışmalarına izin verebilirsin.
- Terminalde açık olan sohbet, mesajını orada kapatınca alır. Mesajlar yalnız uygulama açıkken iletilir.

Bir sohbette ya da `CLAUDE.md` içinde verdiğin talimatlar bunların hepsinden önce gelir.

## Yalnız terminalde yapılabilenler

- Menü açan komutlar: `/config`, `/model`, `/resume`, `/mcp`, `/permissions`, `/agents`, `/login` gibi.
- Görsel yapıştırmak, `@` ile dosya seçmek, Esc Esc ile geri dönmek, klavye kısayolları.
- Terminalde açık olan bir oturuma yazmak. Önce orada kapatman gerekir.
- Claude'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.

## Bilmen gerekenler

- **İzinler:** Varsayılan ayarda, Claude Code'un soracağı her işlem burada da sorulur. Claude Code ayarlarında önceden izin verdiğin işlemler, terminaldeki gibi sorulmaz. "Bütün izinleri atla" seçeneği yoktur.
- **Kullanım:** Mesajlar kendi Claude Code'un üzerinden gider ve planından harcar. Uzun oturumlarda mesaj başına daha çok harcanır.
- **Silme:** Konuşma dosyası, klasörü, dosya geçmişi ve yüklenen dosyalar taşınır. Yazdığın istemler `~/.claude/history.jsonl` içinde kalır; oturumun claude.ai'daki kopyası etkilenmez.
- **Otomatik mesajlar** da planından harcar. Sınırını klasör sayfasından ayarlarsın.
- Uygulama, Claude Code'un biçimini belgelemediği dosyaları okur. Bir Claude Code güncellemesi bir şeyi bozabilir; öyle olursa issue aç.

## Gizlilik ve güvenlik

İnternette bir sunucusu, istatistik toplaması ya da hesabı yoktur. Küçük bir Node.js süreci yalnız `127.0.0.1` adresini dinler, her açılışta yeni bir rastgele anahtar üretir, anahtarsız ya da başka sitelerden gelen istekleri reddeder ve pencereyi kapatınca birkaç saniye içinde kapanır. Yalnız belirli işleri yapabilir: listelemek, okumak, yeniden adlandırmak, kutuya taşımak, sohbet, bağlı sohbetler arasında mesaj iletmek, terminali ve klasörü açmak. Claude'a gönderdiğin mesajlar dışında, burada okuduğun hiçbir şey bilgisayarından çıkmaz.

## Geliştirme

```
npm start    # klasörden çalıştırır
npm test     # görünmez bir Edge ya da Chrome'da uçtan uca testler, bir iki dakika (Node.js 22 gerekir)
```

Testler uydurma oturumlar ve Claude Code yerine geçen bir betik kullanır; hesap istemez, kendi oturumlarına dokunmaz. GitHub bunları Windows, macOS ve Linux'ta çalıştırır. npm bağımlılığı yoktur; `public/lib` içinde [marked](https://github.com/markedjs/marked) 12.0.2 (MIT) ve [DOMPurify](https://github.com/cure53/DOMPurify) 3.5.0 (Apache-2.0 veya MPL-2.0) kopyaları durur.

`CLAUDE_CONFIG_DIR` dikkate alınır.

## Lisans

[MIT](LICENSE). Bağımsız bir projedir; Anthropic tarafından yapılmamış ya da onaylanmamıştır.
