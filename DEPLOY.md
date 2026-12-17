# World Cabinets & Closets iletişim formu

Astro sitesi GitHub Pages üzerinde kalır. Bağımsız Cloudflare Worker, D1, Turnstile ve Resend kullanır. Ek kuyruk, panel veya ücretli plan gerekmez. Site DNS kayıtlarını ve kurumsal postayı koru.

## Yerel doğrulama

Node 24 ve pnpm 10 kullan. Bağımlılıklar kuruluysa ilk satırı atla.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm astro check
pnpm build
PUBLIC_FORM_ENABLED=false pnpm build
```

Testler anahtar gerektirmez. Node SQLite ile hata senaryolarını, Miniflare ile gerçek Worker kodunu ve yerel D1 şemasını sınar. Turnstile ve Resend isteklerini testler yanıtlar. Gerçek e-posta gönderilmez. Worker kodunda doğrulamayı atlayan bir test modu yoktur.

Yerel derlemede form varsayılan olarak kapalıdır. GitHub Pages iş akışında üç açık derleme değişkeniyle etkinleştirilir. Kapalı derlemede telefon uyarısı görünür, alanlar ve gönderim düğmesi devre dışıdır, Turnstile yüklenmez. Açık görünümün yalnızca derlemesini sınamak için örnek komut aşağıda. Gerçek servislere bağlanmadan tarayıcı testi yaparken widget ve Worker isteklerini yerel taklitlerle karşıla.

```sh
PUBLIC_FORM_ENABLED=true PUBLIC_CONTACT_ENDPOINT=https://worker.example.test/api/contact PUBLIC_TURNSTILE_SITE_KEY=offline-only pnpm build
```

## Canlı kurulum için ayrı adımlar

Mevcut canlı kurulum World Cabinets and Closets Cloudflare hesabındadır. Aşağıdaki adımlar yeniden kurulum içindir. Mevcut veritabanını tekrar oluşturma. Formu servisler hazır olduktan sonra aç.

1. Cloudflare üzerinde `world-cabinets-contact` adlı D1 veritabanını oluştur. `wrangler.toml` içindeki `database_id` değerini veritabanı kimliğiyle eşleştir. Bağlantı adı `DB` kalmalı. `pnpm exec wrangler d1 migrations apply world-cabinets-contact --remote` ile şemayı uygula.
2. Turnstile widget'ına yalnızca `worldcabinetsandclosets.com` ve `www.worldcabinetsandclosets.com` ekle. Worker, HTTPS Origin değerini tam eşleşmeyle, Turnstile yanıtını aynı hostname ve `contact` eylemiyle doğrular. Localhost, önizleme alanları ve Origin içermeyen istekler reddedilir.
3. Resend üzerinde `notify.worldcabinetsandclosets.com` alt alanını doğrula. DNS sağlayıcısında yalnızca bu alt alan için istenen gönderim kayıtlarını ekle. Kök alanın MX, SPF, web ve ad sunucusu kayıtlarını değiştirme. Doğrulanmış alt alanda gönderici `form@notify.worldcabinetsandclosets.com`. Alıcı `info@worldcabinetsandclosets.com`, Reply-To ziyaretçinin adresidir.
4. Worker için `TURNSTILE_SECRET`, `RESEND_API_KEY` ve bağımsız, rastgele oluşturulmuş `RATE_LIMIT_SECRET` sırlarını tanımla. Resend anahtarını gönderimle sınırla. Sırları Git'e, GitHub Pages derlemesine veya `PUBLIC_*` değişkenlerine koyma. `.dev.vars.example` yalnızca adları gösterir.
5. Worker'ı `wrangler.toml` ile ayrı yayımla. D1 bağlantısını, sırları ve beş dakikalık Cron Trigger'ı kontrol et. Canlı uç nokta `https://world-cabinets-contact.worldcabinetsandclosets.workers.dev/api/contact`. GitHub Pages iş akışı Worker yayımlamaz.
6. Canlı uç noktanın izinli siteden gelen OPTIONS isteğine 204, boş JSON içeren POST isteğine 400 döndürdüğünü kontrol et.
7. GitHub Pages için `.github/workflows/deploy-pages.yml` dosyasındaki derleme ortamına `PUBLIC_CONTACT_ENDPOINT` olarak tam HTTPS adresini ve `PUBLIC_TURNSTILE_SITE_KEY` olarak açık widget anahtarını ekle. Son olarak `PUBLIC_FORM_ENABLED` değerini `'true'` yap ve siteyi yeniden derle. İş akışı şu an `main` dalına gönderim veya elle başlatma ile çalışır.
8. Yetkili canlı testte işaretlenmiş tek bir form gönder. Talebi D1 üzerinde, alıcı sunucusuna teslimi Resend üzerinde doğrula. Gelen kutusuna yerleştiğini ayrıca alıcı teyit edebilir.

**Geri dönüş** için `PUBLIC_FORM_ENABLED` değerini tekrar `'false'` yapıp statik siteyi yeniden yayımla. Önceden kaydedilmiş taleplerin bildirimlerini tamamlamak için D1 ve zamanlanmış Worker'ı koru.

## Kayıt ve hata takibi

- Tarayıcı `POST /api/contact` ile en fazla 32 KiB JSON gönderir. Sunucu alanları, proje seçimini, gizli şirket alanını ve Turnstile sonucunu denetler. Her IP için sabit 10 dakikalık aralıkta en fazla 5 doğrulanmış isteğe izin verir. Sayaçta IP yerine aralığa özel HMAC saklanır. Cron süresi dolan sayaçları temizler.
- Aynı sekmede aynı alanlar ve yeni Turnstile belirteciyle yapılan tekrar aynı kimliği kullanır. Oturum depolaması engelliyse kimlik sayfa yenilenene kadar korunur. Yeni sekme veya değişen içerik yeni talep oluşturabilir. Aynı kimlikle farklı içerik gelirse Worker 409 döner.
- Başarı D1 kaydını doğrular. D1 hatasında başarı gösterilmez. Bildirim arka planda gönderilir. Kesilirse iki dakikalık kilit süresi sonunda tekrar işlenebilir. Her denemede aynı Resend `Idempotency-Key` kullanılır. Bekleyen işler varken gönderici ve alıcıyı değiştirme.
- Ağ hataları, zaman aşımı, doğrulanamayan kabul, HTTP 408, 429 ve 5xx yanıtları için ilk gönderimden sonra en fazla üç deneme yapılır. Beklemeler sırasıyla 5, 30 ve 120 dakikadır. Daha uzun `Retry-After` süresine uyulur. Cron her beş dakikada en fazla 10 uygun kayıt işler. 20 saati geçen işler ve kalıcı hatalar elle incelemeye bırakılır.
- `sent` Resend'in kabul ettiği kaydı gösterir. Teslimatı gelen kutusundan ayrıca doğrula. Kota veya kesinti sonrasında aşağıdaki sorguyla D1 durumlarını incele. `failed` kayıtlarında yeniden gönderimden önce sağlayıcıdaki kabul durumunu kontrol et. Ziyaretçilerin iletişim bilgileri ve mesajları D1'de kalır. Erişimi sınırla ve canlıya geçmeden saklama süresini belirle. Otomatik talep silme yoktur. İstek gövdelerini, sağlayıcı yanıtlarını veya anahtarları loglama.

```sql
SELECT status, last_error, COUNT(*) AS total, MIN(created_at) AS oldest_unix
FROM inquiries
GROUP BY status, last_error;
```
