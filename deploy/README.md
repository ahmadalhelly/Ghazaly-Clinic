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
5. اكتب `FIRST_OWNER_EMAIL=إيميلك` في `.env` مؤقتًا، وافتح `https://DOMAIN/admin` واعمل أول حساب بنفس الإيميل ده (أي إيميل تاني بيترفض). بعدها امسح السطر وفعّل وضع الصيانة من الإعدادات.

## التحديث والرجوع

من اللوحة: **النظام ← تحديث الموقع** (للمالك بس). `update.sh` بيسأل اللوحة كل دقيقة، ولو المالك طلب نسخة بيسحبها ويشغلها، ولو ما اشتغلتش سليمة بيرجع للي قبلها لوحده.

الإعداد مرة واحدة:

```sh
cd ~/sites/ghazaly-web
echo "DEPLOY_AGENT_SECRET=$(openssl rand -hex 32)" >> .env
docker compose up -d web
crontab -e
# * * * * * ~/sites/ghazaly-web/update.sh >> ~/sites/ghazaly-web/update.log 2>&1
```

وفي اللوحة حط توكن GitHub من نوع Fine-grained، على المستودع ده بس، بصلاحية Actions: Read-only.

يدوي من السيرفر:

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

بعد كل تشغيل، `backup.sh` بيبلّغ اللوحة بالنتيجة على `/api/internal/backup-report` بالـ `BACKUP_REPORT_SECRET` اللي في `.env`، وده اللي بيظهر في كارت «النسخ الاحتياطي» في الرئيسية. لو فات يوم من غير نسخة ناجحة، الكارت بيقلب تحذير.

### نسخة يدوي على Drive من اللوحة

من **النسخ الاحتياطي** في اللوحة، المالك (أو أي حد ليه صلاحية النسخ الاحتياطي) يكتب كلمة سر للنسخة ويختار أي حساب جوجل. الداتابيز والصور بيتشفروا بكلمة السر دي جوه السيرفر وبيترفعوا على Drive، وإذن جوجل بيتلغى أول ما الرفع يخلص. كلمة السر ما بتتحفظش في أي مكان.

فك تشفير نسخة يدوي:

```sh
BACKUP_PASSPHRASE='...' node scripts/decrypt-backup.mjs ghazaly-<stamp>-db.dump.enc > db.dump
BACKUP_PASSPHRASE='...' node scripts/decrypt-backup.mjs ghazaly-<stamp>-media.tar.gz.enc | tar -xzf - -C media/
```

### ربط جوجل (مرة واحدة)

1. في Google Cloud Console: APIs & Services ← Credentials ← Create OAuth client ← Web application.
2. Authorized redirect URI: `https://DOMAIN/api/google/callback` (اللوحة بتعرضه بالظبط في «التكاملات»).
3. فعّل Google Drive API، وفي OAuth consent screen ضيف scope `drive.file` بس.
4. حط الـ Client ID والـ Client Secret في **التكاملات ← حساب جوجل** في اللوحة، وعلّم على «اسمح للفريق يدخل بحساب جوجل» لو عاوز الدخول بجوجل.

الاسترجاع:

```sh
rclone copy <BACKUP_REMOTE>/db/db-<stamp>.dump.gpg backups/
gpg --decrypt --passphrase-file ~/.config/ghazaly/backup-passphrase backups/db-<stamp>.dump.gpg \
  | docker compose exec -T db pg_restore -U postgres -d ghazaly --clean --if-exists --no-owner --role=ghazaly_app
rclone copy ghazaly-media:current "$(docker volume inspect ghazaly_media --format '{{ .Mountpoint }}')"
```

## لو المالك ضيّع موبايل التحقق بخطوتين وأكواد الطوارئ

أي حد تاني معاه صلاحية الفريق يقدر يدوس «ابدأ من جديد» جنب اسمه في «الفريق والصلاحيات». لو مفيش، من السيرفر:

```sh
cd ~/sites/ghazaly-web
docker compose exec -T db psql -U postgres -d ghazaly -c "update users set two_factor_secret = null, two_factor_enabled_at = null where email = 'EMAIL'"
```

وأول ما يدخل هيفعّله من جديد.

## يوم الإطلاق

- اقفل وضع الصيانة من لوحة التحكم.
- خلّي `ROBOTS_TAG=all` في `.env`، وبعدين `docker compose up -d`.
