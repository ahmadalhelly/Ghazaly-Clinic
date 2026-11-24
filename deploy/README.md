# النشر على السيرفر

الموقع شغال على VPS هوستنجر جنب n8n وباقي المواقع، ورا Traefik الموجود (`root-traefik-1`). مفيش build على السيرفر: GitHub Actions بيبني الصورة ويرفعها على GHCR، والسيرفر بيعمل `pull` بس.

| الكونتينر | الدومين | فيه إيه |
|---|---|---|
| `ghazaly-web` | `DOMAIN` | الموقع ولوحة التحكم (Next.js + Payload) |
| `ghazaly-db` | من غير دومين | PostgreSQL على شبكة داخلية مقفولة |

الحاجات اللي ما بنلمسهاش: Traefik والـ n8n والـ Evolution API وأي موقع تاني. مفيش `ports:` في الملف، والدخول كله من Traefik على شبكة `root_default`.

## قبل أي تغيير

```sh
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}\t{{.Status}}'
free -h && df -h /
docker stats --no-stream
ls ~/sites/
```

الموقع محتاج حوالي 1.5 جيجا رامات في أقصى حالاته، ولازم يفضل 1.5 جيجا فاضية بعده.

## أول تشغيل

1. الـ DNS: سجل A لـ `DOMAIN` على IP السيرفر، ونستنى لحد ما يرد.
2. الفولدر:
   ```sh
   mkdir -p ~/sites/ghazaly-web && cd ~/sites/ghazaly-web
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
5. افتح `https://DOMAIN/admin` **فورًا** واعمل أول حساب أدمن، وفعّل وضع الصيانة من الإعدادات. لحد ما الحساب الأول يتعمل، صفحة التسجيل مفتوحة لأي حد يوصل للدومين.

## التحديث والرجوع

```sh
cd ~/sites/ghazaly-web
sed -i 's/^APP_TAG=.*/APP_TAG=<sha>/' .env
docker compose pull && docker compose up -d
```

الرجوع لنسخة قديمة نفس الخطوات بالـ SHA القديم. الـ migrations ما بترجعش لوحدها، فقبل أي تحديث فيه migration خد نسخة احتياطية.

## النسخ الاحتياطي

`backup.sh` بيشتغل كل يوم:
- dump من الداتابيز متشفر بـ gpg، بيترفع على `BACKUP_REMOTE/db` وبيتمسح بعد 30 يوم.
- الصور والملفات بتترفع على `BACKUP_MEDIA_REMOTE` (remote من نوع crypt في rclone)، والجديد بس هو اللي بيترفع. أي ملف يتمسح من اللوحة بيتنقل لـ `removed/<التاريخ>` بدل ما يتمسح.

الإعداد مرة واحدة:

```sh
mkdir -p ~/.config/ghazaly
openssl rand -hex 32 > ~/.config/ghazaly/backup-passphrase && chmod 600 ~/.config/ghazaly/backup-passphrase
rclone config create ghazaly-media crypt remote=<BACKUP_REMOTE>/media \
  password="$(rclone obscure "$(openssl rand -hex 32)")" password2="$(rclone obscure "$(openssl rand -hex 32)")"
crontab -e
# 15 2 * * * ~/sites/ghazaly-web/backup.sh >> ~/sites/ghazaly-web/backups/backup.log 2>&1
```

احتفظ برة السيرفر (مدير باسوردات) بنسخة من `~/.config/ghazaly/backup-passphrase` و `~/.config/rclone/rclone.conf`. من غيرهم النسخ الاحتياطية ملهاش لازمة.

الاسترجاع:

```sh
rclone copy <BACKUP_REMOTE>/db/db-<stamp>.dump.gpg backups/
gpg --decrypt --passphrase-file ~/.config/ghazaly/backup-passphrase backups/db-<stamp>.dump.gpg \
  | docker compose exec -T db pg_restore -U postgres -d ghazaly --clean --if-exists --no-owner --role=ghazaly_app
rclone copy ghazaly-media:current "$(docker volume inspect ghazaly_media --format '{{ .Mountpoint }}')"
```

## يوم الإطلاق

- اقفل وضع الصيانة من لوحة التحكم.
- خلّي `ROBOTS_TAG=all` في `.env`، وبعدين `docker compose up -d`.
