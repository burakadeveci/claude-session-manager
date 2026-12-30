# Claude Code için Oturum Yöneticisi

*[English](README.md)*

[Claude Code](https://claude.com/claude-code) oturumlarını listeleyen küçük bir Windows uygulaması. Hangi terminalde kaldığını hatırlamana gerek kalmadan oturumlarını bulur, okur, sürdürür, yeniden adlandırır ve temizlersin.

![Uydurma oturumlarla uygulamanın görünümü](docs/screenshot.png)

- **Bul:** Başlıklarda ve bütün konuşmaların içinde ara; tarihe, boyuta ya da uzunluğa göre sırala; açık, boş ve eski oturumları süz.
- **Oku:** Konuşmanın tamamı, tabloları ve kodlarıyla.
- **Sürdür:** Mesaj yaz, cevap aynı pencerede aksın ve aynı oturuma kaydedilsin. Claude dosya değiştirmek ya da komut çalıştırmak isterse **İzin ver / Reddet** diye sorar. İstersen tek tıkla terminalde devam et.
- **Temizle:** Oturumları yeniden adlandır, tek tek ya da topluca sil. Silinenler Geri Dönüşüm Kutusu'na gider; terminalde açık olan oturuma dokunulmaz.
- **Ayarlar:** Açık veya koyu tema, istediğin renk, Türkçe veya İngilizce.

## Kurulum

Windows 10 veya 11, giriş yapılmış Claude Code ve [Node.js](https://nodejs.org) 20.11 veya üstü gerekir. Node.js yoksa kurulum onu da kurmayı önerir. Pencere için Windows'ta hazır gelen Microsoft Edge ya da Chrome kullanılır.

1. Bu depoyu indir: **Code → Download ZIP**, sonra zip'ten çıkar.
2. `install.cmd` dosyasına çift tıkla. Windows bilinmeyen yayımcı uyarısı verirse sebebi betiğin imzasız olmasıdır; istersen önce `install.ps1` dosyasını oku.
3. Masaüstündeki **Oturum Yöneticisi** simgesine çift tıkla.

Yönetici izni istemez. Kendini `%LOCALAPPDATA%\Programs\OturumYoneticisi` klasörüne kopyalar, indirdiğin klasörü silebilirsin. Güncellemek için yeniden indirip `install.cmd` çalıştır. Kaldırmak için `uninstall.cmd` çalıştır; oturumların kalır.

macOS ve Linux henüz desteklenmiyor.

## Yalnız terminalde yapılabilenler

- Menü açan komutlar: `/config`, `/model`, `/resume`, `/mcp`, `/permissions`, `/agents`, `/login` gibi.
- Görsel yapıştırmak, `@` ile dosya seçmek, Esc Esc ile geri dönmek, klavye kısayolları.
- Terminalde açık olan bir oturuma yazmak. Önce orada kapatman gerekir.
- Claude'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.

## Bilmen gerekenler

- **İzinler:** Varsayılan ayarda, Claude Code'un soracağı her işlem burada da sorulur. Claude Code ayarlarında önceden izin verdiğin işlemler, terminaldeki gibi sorulmaz. "Bütün izinleri atla" seçeneği yoktur.
- **Kullanım:** Mesajlar kendi Claude Code'un üzerinden gider ve planından harcar. Uzun oturumlarda mesaj başına daha çok harcanır.
- **Silme:** Konuşma dosyası, klasörü, dosya geçmişi ve yüklenen dosyalar taşınır. Yazdığın istemler `~/.claude/history.jsonl` içinde kalır; oturumun claude.ai'daki kopyası etkilenmez.
- Uygulama, Claude Code'un biçimini belgelemediği dosyaları okur. Bir Claude Code güncellemesi bir şeyi bozabilir; öyle olursa issue aç.

## Gizlilik ve güvenlik

İnternette bir sunucusu, istatistik toplaması ya da hesabı yoktur. Küçük bir Node.js süreci yalnız `127.0.0.1` adresini dinler, her açılışta yeni bir rastgele anahtar üretir, anahtarsız ya da başka sitelerden gelen istekleri reddeder ve pencereyi kapatınca birkaç saniye içinde kapanır. Yalnız belirli işleri yapabilir: listelemek, okumak, yeniden adlandırmak, kutuya taşımak, sohbet, terminali ve klasörü açmak. Claude'a gönderdiğin mesajlar dışında, burada okuduğun hiçbir şey bilgisayarından çıkmaz.

## Geliştirme

```
npm start    # klasörden çalıştırır
npm test     # görünmez bir Edge'de uçtan uca test, yaklaşık 40 saniye (Node.js 22 gerekir)
```

Test uydurma oturumlar ve Claude Code yerine geçen bir betik kullanır; hesap istemez, kendi oturumlarına dokunmaz. npm bağımlılığı yoktur; `public/lib` içinde [marked](https://github.com/markedjs/marked) 12.0.2 (MIT) ve [DOMPurify](https://github.com/cure53/DOMPurify) 3.5.0 (Apache-2.0 veya MPL-2.0) kopyaları durur.

`CLAUDE_CONFIG_DIR` dikkate alınır.

## Lisans

[MIT](LICENSE). Bağımsız bir projedir; Anthropic tarafından yapılmamış ya da onaylanmamıştır.
