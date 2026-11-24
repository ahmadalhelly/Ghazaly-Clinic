# النشر على السيرفر

الموقع شغال على VPS هوستنجر جنب n8n وباقي المواقع، ورا Traefik الموجود (`root-traefik-1`). مفيش build على السيرفر: GitHub Actions بيبني الصورتين ويرفعهم على GHCR، والسيرفر بيعمل `pull` بس.

| الكونتينر | الدومين | فيه إيه |
|---|---|---|
| `ghazaly-site-1` | `SITE_DOMAIN` | التصميم المعتمد (nginx) |
| `ghazaly-web-1` | `ADMIN_DOMAIN` | لوحة التحكم وصفحات الموافقة (Next.js + Payload) |
| `ghazaly-db-1` | من غير دومين | PostgreSQL على شبكة داخلية مقفولة |

الحاجات اللي ما بنلمسهاش: Traefik والـ n8n والـ Evolution API وأي موقع تاني. مفيش `ports:` في الملف، والدخول كله من Traefik على شبكة `root_default`.

## قبل أي تغيير

```sh
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}\t{{.Status}}'
free -h && df -h /
docker stats --no-stream
ls ~/sites/
```

الموقع محتاج حوالي 1.6 جيجا رامات في أقصى حالاته، ولازم يفضل 1.5 جيجا فاضية بعده.

## أول تشغيل

1. الـ DNS: سجل A لـ `SITE_DOMAIN` و `ADMIN_DOMAIN` على IP السيرفر، ونستنى لحد ما يردّوا.
2. الفولدر:
   ```sh
   mkdir -p ~/sites/ghazaly && cd ~/sites/ghazaly
   # انسخ هنا: docker-compose.yml و backup.sh و db/init/
   cp .env.example .env && chmod 600 .env
   ```
   املا `.env`، وكل secret بيتعمل بـ `openssl rand -hex 32`. `APP_TAG` هو الـ commit SHA اللي اتبنى على GitHub Actions.
3. لو الصور private، سجّل دخول GHCR بتوكن صلاحيته `read:packages` بس:
   ```sh
   docker login ghcr.io -u ahmadalhelly
   ```
4. التشغيل:
   ```sh
   docker compose pull && docker compose up -d
   docker compose ps
   ```
   الـ migrations بتشتغل لوحدها أول ما `web` يقوم.
5. افتح `https://ADMIN_DOMAIN/admin` **فورًا** واعمل أول حساب أدمن. لحد ما الحساب الأول يتعمل، صفحة التسجيل مفتوحة لأي حد يوصل للدومين.

## التحديث والرجوع

```sh
cd ~/sites/ghazaly
sed -i 's/^APP_TAG=.*/APP_TAG=<sha>/' .env
docker compose pull && docker compose up -d
```

الرجوع لنسخة قديمة نفس الخطوات بالـ SHA القديم. الـ migrations ما بترجعش لوحدها، فقبل أي تحديث فيه migration خد نسخة احتياطية.

## النسخ الاحتياطي

`backup.sh` بياخد dump من الداتابيز وأرشيف من الصور، ويشفرهم بـ gpg، ويسيبهم في `backups/` 14 يوم، ويرفعهم على Google Drive بـ rclone.

```sh
mkdir -p ~/.config/ghazaly
openssl rand -hex 32 > ~/.config/ghazaly/backup-passphrase && chmod 600 ~/.config/ghazaly/backup-passphrase
crontab -e
# 15 2 * * * ~/sites/ghazaly/backup.sh >> ~/sites/ghazaly/backups/backup.log 2>&1
```

احتفظ بنسخة من الـ passphrase برة السيرفر (مدير باسوردات). من غيرها النسخ الاحتياطية ملهاش لازمة.

الاسترجاع:

```sh
gpg --decrypt --passphrase-file ~/.config/ghazaly/backup-passphrase backups/db-<stamp>.dump.gpg \
  | docker compose exec -T db pg_restore -U postgres -d ghazaly --clean --if-exists --no-owner --role=ghazaly_app
```

## يوم الإطلاق

- غيّر `SITE_DOMAIN` للدومين الأساسي، و `SITE_ROBOTS_TAG=all`، وبعدين `docker compose up -d`.
- لوحة التحكم بتفضل `noindex` دايمًا.
