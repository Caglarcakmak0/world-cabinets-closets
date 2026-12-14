# Yayına alma rehberi

Site Cloudflare Pages üzerinde çalışır. Form e-postaları Resend ile gönderilir. Eski GitHub Pages sitesi geri dönüş için ilk hafta açık kalır.

## 1. Hesaplar ve proje

1. Cloudflare hesabı oluştur (ücretsiz plan yeterli).
2. Workers & Pages bölümünden Create, ardından Pages, ardından Connect to Git adımlarını izle. GitHub reposunu ve `astro` dalını seç. Başka yol olarak `pnpm build` sonrası `pnpm exec wrangler pages deploy dist --project-name world-cabinets` komutu da çalışır.
3. Build command: `pnpm build`. Build output directory: `dist`.
4. Environment variables bölümüne `NODE_VERSION=24` ekle.
5. Settings, Variables and Secrets bölümünde `RESEND_API_KEY` adıyla bir secret ekle. Anahtarı Resend panelinden alırsın. Anahtarı koda ya da repoya yazma.
6. `TO_EMAIL` ve `FROM_EMAIL` değerleri `wrangler.toml` içinde duruyor. Gerekirse oradan değiştir.

## 2. Resend alan adı doğrulaması

1. Resend hesabı aç ve Domains bölümünde `worldcabinetsandclosets.com` alanını ekle.
2. Resend sana birkaç DNS kaydı verir (SPF, DKIM ve isteğe bağlı DMARC). Bunları DNS paneline olduğu gibi ekle.
3. Mevcut MX kayıtlarına dokunma. Resend gönderim için genelde `send` gibi bir alt alan kullanır, bu yüzden gelen posta etkilenmez. Resend'in verdiği MX kaydı bir alt alandaysa onu ekle, kök alandaki MX'i silme.
4. Alan adı "Verified" olunca `FROM_EMAIL` adresinin bu alanda olduğundan emin ol.

## 3. Turnstile (isteğe bağlı)

Spam artarsa Cloudflare panelinde bir Turnstile widget oluştur ve secret değerini `TURNSTILE_SECRET` olarak Pages'e ekle. Form tarafında widget'ı sayfaya eklemek ayrı bir iştir, `cf-turnstile-response` alanı formda olmalıdır. Secret yoksa kontrol atlanır. Şimdilik gizli `company` alanı (honeypot) yeterli bir ilk savunmadır.

## 4. DNS geçişi (worldcabinetsandclosets.com)

1. Geçişten bir gün önce mevcut DNS kayıtlarının TTL değerini 300 saniyeye indir.
2. Tüm mevcut DNS kayıtlarının ekran görüntüsünü ya da dışa aktarımını yedekle.
3. Önce `world-cabinets.pages.dev` adresinde siteyi, formu ve eski URL yönlendirmelerini test et.
4. Pages projesinde Custom domains bölümünden `worldcabinetsandclosets.com` ve `www.worldcabinetsandclosets.com` alanlarını ekle.
5. Alan adı Cloudflare DNS kullanıyorsa kayıtlar otomatik eklenir. Başka bir sağlayıcıdaysa GitHub Pages A kayıtlarını silip apex için Cloudflare'in gösterdiği hedefi (CNAME flattening ya da ALIAS) kullan, `www` için CNAME'i `world-cabinets.pages.dev` yap.
6. SSL sertifikası birkaç dakika içinde hazır olur. Sonra ana sayfayı, `/contact/` formunu ve birkaç eski adresi (`/Kitchen-Remodeling.html` gibi) kontrol et.
7. Bir hafta sorun çıkmazsa TTL değerlerini eski haline getir.

## 5. Geri dönüş

Sorun olursa DNS'i GitHub Pages'e geri çevir:

- Apex için A kayıtları: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
- `www` için CNAME: `caglarcakmak0.github.io`.

GitHub Pages ayarı ilk hafta açık kalmalı. TTL düşük olduğu için geri dönüş birkaç dakika sürer.

## 6. Yerelde test

```
pnpm install
pnpm build
cp .dev.vars.example .dev.vars
pnpm exec wrangler pages dev dist --port 8788
```

`.dev.vars` içindeki `RESEND_DRY_RUN=1` e-posta göndermez, içeriği terminale yazar ve başarılı yanıt döner. Bu ayarı yalnızca yerelde kullan, Cloudflare paneline ekleme. Örnek istek:

```
curl -i -H 'Accept: application/json' -F name=Ali -F email=ali@example.com -F message=Merhaba http://localhost:8788/api/contact
```

Gerçek gönderimi denemek için `.dev.vars` içinde `RESEND_DRY_RUN` satırını silip gerçek bir `RESEND_API_KEY` yaz.

## 7. Trailing slash davranışı

Astro sayfaları `about/index.html` biçiminde üretir. Cloudflare Pages bu klasör sayfalarını `/about/` adresinde sunar. Yerel wrangler testinde `/about` adresi 200 döndü, ancak o sırada `about` sayfası henüz derlenmemişti, bu yüzden sonuç güvenilir değil. Canlıda `/about` adresinin `/about/` adresine yönlenmesi beklenir. Bunu yayından sonra `curl -I https://worldcabinetsandclosets.com/about` ile kontrol et. Sitemap ve canonical adresleri `/about/` biçiminde kalmalıdır.
