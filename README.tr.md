# Claude Code için Oturum Yöneticisi

[English](README.md) · **Türkçe**

[Claude Code](https://claude.com/claude-code) oturumlarını listeleyen küçük bir masaüstü uygulaması (Windows, macOS, Linux). Oturumlarını bulur, okur, sürdürür, yeniden adlandırır, temizler, klasörlere ayırır ve birlikte çalıştırırsın.

> **Kurulu ve giriş yapılmış [Claude Code](https://code.claude.com/docs/en/setup) gerekir.** Uygulama onun oturumlarını okur ve sohbeti onun üzerinden yapar. Claude masaüstü uygulaması gerekmez.

![Yan yana iki uydurma sohbet, biri izin bekliyor](docs/tr/main.webp)

- **Bul:** Başlıklarda ve bütün konuşmaların içinde ara; tarihe, boyuta ya da uzunluğa göre sırala; açık, boş ve eski oturumları süz.
- **Oku:** Konuşmanın tamamı, tabloları ve kodlarıyla. Çalıştırılan her komut, değişen satırlar (yeşil ve kırmızı), alt ajanlar ve kaydedilen düşünmeler birer satırdır; tıklayınca açılır.
- **Sürdür ya da başlat:** Mesaj yaz, cevap aynı pencerede aksın ve aynı oturuma kaydedilsin. İstediğin proje klasöründe yeni sohbet aç ya da tek tıkla terminal sekmesinde devam et. Modeli ve düşünme düzeyini seç, sohbeti çatallayıp kopyasında ilerle.
- **Claude çalışırken de yaz:** Enter mesajını sıraya ekler, Ctrl+Enter işi kesmeden hemen iletir: Claude onu o anki adımını bitirince görür. Bekleyen mesajı geri alabilirsin. Yukarı ok, o sohbette eskiden yazdıklarını getirir.
- **Dosya ekle:** Dosya, resim ve klasörleri sohbete sürükle, yapıştır ya da ataş düğmesini kullan. Yolları mesaja yazılır; resimleri Claude doğrudan görür.
- **Bağlamı gör:** Her sohbetin bağlamının ne kadar dolduğunu bir çubuk gösterir. Eski kısmın kaç token olunca özetleneceğini sen seçersin.
- **Yan yana:** Birkaç sohbeti aynı anda aç. İstediğin pencereyi sağa ya da aşağı böl, tek tıkla dörtlü düzene geç. Pencereleri başlığından tutup taşı, boyutlandır, küçült, tam boy yap. Düzenin bir sonraki açılışta aynı kalır.
- **Seni bekleyeni gör:** İzin bekleyen sohbetler ses ve bildirimle en üste çıkar. Yazan, terminalde açık olan, sırada bekleyen ve okunmamış cevabı olan sohbetlerin her birinin kendi rengi vardır.
- **Kendi düzenin:** Sohbete sağ tıklayıp renk ya da emoji ver, sabitle, ertele, taşı.
- **Hatırlatıcılar ve görevler:** Seçtiğin saatte hatırlatılsın ya da Claude bir işi bir kez, her gün, hafta içi veya haftada bir yapsın.
- **Pencereyi kapat, iş sürsün:** Çalışan sohbetler arka planda devam eder; bitince ya da sana ihtiyaç olunca küçük bir pencere haber verir.
- **İzinler:** Claude'un sormadan neler yapabileceğini genel olarak, klasöre ya da sohbete göre seç.
- **Klasörler:** Oturumları klasörlere sürükle. Dosyaların yeri değişmez.
- **Sohbetleri konuştur:** Aynı klasördeki ya da eşleştirdiğin sohbetler birbirinden iş isteyebilir ve birbirine not bırakabilir. Ayrıntısı aşağıda.
- **Temizle:** Oturumları yeniden adlandır, tek tek ya da topluca sil. İstersen yazdığın mesajlar ve Claude'un oluşturduğu dosyalar da gider. Silinenler Geri Dönüşüm Kutusu'na gider; terminalde açık olan oturuma dokunulmaz.
- **Ayarlar:** Açık veya koyu tema, istediğin renk, uygulamanın simgesi (istediğin renkte altı çizim ya da kendi resmin), yazı boyutu ve tipi, açılış ekranı, klavye kısayolları, kısa tanıtım, Türkçe veya İngilizce, yazım denetiminin dili, mesaj kutusunun boyu, ses ve bildirimler, güncelleme.

## Görseller

**Aynı anda dört sohbet, koyu temada**

![Aynı anda dört sohbet, koyu temada](docs/tr/four.webp)

**Claude'un yaptıkları, adım adım, değişen satırlarla**

![Claude'un yaptıkları, adım adım, değişen satırlarla](docs/tr/steps.webp)

**Birlikte çalışan sohbetlerin klasörü: rolleri ve yazışmaları**

![Birlikte çalışan sohbetlerin klasörü: rolleri ve yazışmaları](docs/tr/folder.webp)

| Sohbete sağ tıklayınca | Hatırlatıcılar ve görevler |
|---|---|
| ![Sohbete sağ tıklayınca](docs/tr/menu.webp) | ![Hatırlatıcılar ve görevler](docs/tr/tasks.webp) |

| Ayarlar | Uygulamanın simgesi |
|---|---|
| ![Ayarlar](docs/tr/settings.webp) | ![Uygulamanın simgesi](docs/tr/icon.webp) |

## Kurulum

Claude Code (yukarıya bak) ve pencere için Microsoft Edge, Chrome, Brave ya da Chromium gerekir. Windows'ta Edge hazır gelir. **Node.js kurulumla birlikte gelir:** Bilgisayarında Node.js 20.11 veya üstü yoksa kurulum resmi sürümü nodejs.org'dan indirir, doğrular ve yalnız uygulamanın klasöründe tutar. Sistemindeki başka bir şey değişmez, yönetici izni gerekmez.

1. Bu depoyu indir: **Code → Download ZIP**, sonra zip'ten çıkar.
2. Kurulumu çalıştır:
   - **Windows 10 veya 11:** `install.cmd` dosyasına çift tıkla. Windows bilinmeyen yayımcı uyarısı verirse sebebi betiğin imzasız olmasıdır; istersen önce `install.ps1` dosyasını oku.
   - **macOS veya Linux:** Klasörde bir terminal açıp `sh install.sh` çalıştır.
3. **Oturum Yöneticisi**'ni masaüstünden ya da uygulamalarından aç. Kısa bir tanıtım neyin nerede olduğunu gösterir; atlayabilir, kapatabilir ya da Ayarlar'dan yeniden açabilirsin.

İndirdiğin klasörü sonra silebilirsin. Yeni sürüm çıkınca uygulama haber verir: **Şimdi güncelle** düğmesine bas; çalışan sohbet kalmayınca indirir, kurar ve yeniden açılır. Sen basmadan hiçbir şey kurulmaz, bir aksilik olursa eski sürüm kalır. (1.4.1 ve öncesinden geçerken bir kez daha indirip kurulumu çalıştır.) Kaldırmak için `uninstall.cmd` ya da `sh uninstall.sh` çalıştır; oturumların kalır.

Uygulama Windows'ta geliştirildi. macOS ve Linux'ta otomatik test ediliyor ama henüz az kişi kullandı; bir sorun görürsen issue aç.

## Birlikte çalışan sohbetler

Bir projenin sohbetlerini aynı klasöre koy: örneğin bir yönetici, bir araştırmacı ve bir yazar, ya da bir backend ve bir frontend. Klasör sayfasında her birine kısa bir **rol** yaz. Sonra yöneticiye her zamanki gibi iş ver. Yalnız iki sohbeti bağlamak için birini açıp **Eşleştir**'e bas.

- **Mesaj:** Bir sohbet diğerinden bir şey ister. O sohbet çalışır, cevabı kendiliğinden geri gider. Birkaç sohbete sorulduysa cevaplar birlikte döner.
- **Not:** Bir sohbet neyi bitirdiğini ya da kararlaştırdığını kısaca yazar. Kimseyi çalıştırmaz; diğerleri sıradaki işlerinin başında okur. Her sohbetin iş bitince mi, yalnız sorulunca mı haber vereceğini ya da hiç vermeyeceğini sen seçersin.
- **Söz sende:** Başka sohbetten gelen mesaj senin emrin sayılmaz, her sohbet kendi izniyle çalışır. Biri dosya düzenlemek için sorunca, o iş bitene kadar bütün sohbetlerin dosya düzenlemelerine birden izin verebilirsin. Bir işte 10 otomatik mesajdan sonra (değiştirebilirsin) uygulama durup sana sorar. **Hepsini durdur** her şeyi bitirir.
- Aynı proje klasöründe çalışan sohbetler sırayla çalışır, birbirinin dosyasını ezmez. Araştırma gibi dosya değiştirmeyen işlerde aynı anda çalışmalarına izin verebilirsin.
- Terminalde açık olan sohbet, mesajını orada kapatınca alır. Mesajlar yalnız uygulama ya da arka planı çalışırken iletilir.

Bir sohbette ya da `CLAUDE.md` içinde verdiğin talimatlar bunların hepsinden önce gelir.

## Yalnız terminalde yapılabilenler

- Menü açan komutlar: `/config`, `/resume`, `/mcp`, `/permissions`, `/agents`, `/login` gibi.
- `@` ile dosya seçmek, Esc Esc ile geri dönmek.
- Terminalde açık olan bir oturuma yazmak. Önce orada kapatman gerekir.
- Claude'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.

## Bilmen gerekenler

- **İzinler:** Sen değiştirmedikçe sohbetler Claude Code'un **Auto** moduyla çalışır: Claude sıradan işleri sormadan yapar, riskli gördüğünü durdurur ya da sana sorar. Yanılabilir; önemli dosyalarda **Her işlemde sor**'u seç. "Bütün izinleri atla" modu yoktur. Hesabında ya da sürümünde Auto yoksa uygulama bunu söyler.
- **"Bu iş bitene kadar dosya düzenlemelerini sorma"** projenin içindeki sıradan dosyaları kapsar. Komutlar, `.git` ya da `.env` gibi gizli dosyalar ve projenin dışındaki her şey yine sorulur.
- **Kullanım:** Mesajlar kendi Claude Code'un üzerinden gider ve planından harcar. Uzun oturumlarda mesaj başına daha çok harcanır.
- **Silme:** Konuşma dosyası, klasörü, dosya geçmişi ve yüklenen dosyalar taşınır. Silerken seçmezsen iki şey kalır: `~/.claude/history.jsonl` içindeki yazdığın mesajlar ve Claude'un o sohbette oluşturduğu dosyalar (bunları tek tek işaretlersin). Önceden var olan dosyalar ve komutların oluşturdukları listede çıkmaz. Oturumun claude.ai'daki kopyası etkilenmez.
- **Hatırlatıcılar ve görevler** uygulama kapalıyken de çalışır: Sisteminin zamanlayıcısındaki tek bir kayıt sıradaki saati tutar ve uygulamanın arka planını başlatır. Bilgisayar kapalıysa açılınca hatırlatılır; birkaç dakikadan çok geciken görev önce sana sorar. Görev de her mesaj gibi planından harcar ve onun için seçtiğin izinle çalışır.
- **Düşünmeler:** Claude Code çoğunu metinsiz kaydeder. Onlarda yalnız "Düşündü" yazar.
- **Eklenen dosyalar:** Tarayıcı, sürüklenen dosyanın yerini söylemez. Uygulama dosyayı açık Explorer pencerelerinde, proje klasöründe, masaüstünde, indirilenlerde, belgelerde ve resimlerde adı, boyutu ve tarihiyle arar. Emin olamazsa kendi klasörüne bir kopya koyup Claude'a onun yolunu verir; kopya, sohbetle birlikte silinir.
- **Yazım denetimi ve bildirim izni** uygulamanın kendi tarayıcı profiline yazılır; değişiklik, uygulamayı kapatıp açınca geçerli olur. macOS'ta denetimin dilini sistem belirleyebilir.
- **Otomatik mesajlar** da planından harcar. Sınırını klasör sayfasından ayarlarsın.
- Uygulama, Claude Code'un biçimini belgelemediği dosyaları okur. Bir Claude Code güncellemesi bir şeyi bozabilir; öyle olursa issue aç.

## Gizlilik ve güvenlik

İnternette bir sunucusu, istatistik toplaması ya da hesabı yoktur. Açılınca (ve açık kaldıkça günde iki kez) GitHub'dan yalnız en yeni sürümün numarasını okur; bunu Ayarlar'dan kapatabilirsin. Güncellemeyi yalnız sen düğmeye basınca indirir. Küçük bir Node.js süreci yalnız `127.0.0.1` adresini dinler, her açılışta yeni bir rastgele anahtar üretir, anahtarsız ya da başka sitelerden gelen istekleri reddeder ve pencereyi kapatınca birkaç saniye içinde, çalışan sohbet varsa o bitince kapanır. Yalnız belirli işleri yapabilir: listelemek, okumak, yeniden adlandırmak, kutuya taşımak, sohbet, bağlı sohbetler arasında mesaj iletmek, zamanlayıcısını kurmak; terminali, klasörü, claude.ai'daki bir artifact'ı ya da bize yazılacak bir e-postayı açmak. Claude'a gönderdiğin mesajlar ve ekleri dışında, burada okuduğun hiçbir şey bilgisayarından çıkmaz.

## Geliştirme

```
npm start    # klasörden çalıştırır
npm test     # görünmez bir Edge ya da Chrome'da uçtan uca testler, iki dakika kadar (Node.js 22 gerekir)
```

Testler uydurma oturumlar ve Claude Code yerine geçen bir betik kullanır; hesap istemez, kendi oturumlarına dokunmaz. GitHub bunları Windows, macOS ve Linux'ta çalıştırır. npm bağımlılığı yoktur; `public/lib` içinde [marked](https://github.com/markedjs/marked) 12.0.2 (MIT) ve [DOMPurify](https://github.com/cure53/DOMPurify) 3.5.0 (Apache-2.0 veya MPL-2.0) kopyaları durur.

`CLAUDE_CONFIG_DIR` dikkate alınır.

## Lisans

[MIT](LICENSE). Bağımsız bir projedir; Anthropic tarafından yapılmamış ya da onaylanmamıştır.
