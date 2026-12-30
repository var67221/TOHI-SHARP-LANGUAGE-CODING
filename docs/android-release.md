# TOHI Build · Android releases

## التوقيع التلقائي من الطرفية

تحتاج JDK 17 أو 21 وأدوات Android SDK 35 وBuild Tools 35.0.0. اضبط ANDROID_HOME وأضف java وkeytool إلى PATH. لبناء AAB نزّل [bundletool-all-1.18.3.jar](https://github.com/google/bundletool/releases/download/1.18.3) واحفظه باسم `bundletool.jar` داخل `.tohi` في مجلد المستخدم، أو حدّد مساره بمتغير TOHI_BUNDLETOOL.

إذا عندك تطبيق سابق، استعمل مفتاحه الأصلي في الإعدادات أدناه. للتطبيق الجديد نفّذ هذين الأمرين مرة واحدة في TOHI CMD على Windows. اختَر كلمة سر قوية واحتفظ بنسخة احتياطية من المفتاح وكلمة السر بمكانين آمنين.

```powershell
tohi signing init
tohi signing remember
```

الأمر الثاني اختياري، يحفظ كلمة السر مشفّرة لحسابك على Windows عبر DPAPI. البرامج العاملة بحسابك ممكن تستخدمها. لإزالة النسخة المحفوظة دون حذف المفتاح استخدم `tohi signing forget`. بعدها تقدر تبني وتوقّع تلقائيًا من الطرفية أو من Ctrl+B بالمحرر. التوقيع وحده ما ينشر التطبيق بالمتجر.

```powershell
tohi build main.tohi -t apk --release
tohi build main.tohi -t aab --release
```

الناتج `main-release.apk` و`main-release.aab`. الأول قابل للتثبيت مباشرة والثاني للرفع على Google Play. للنشر اختَر معرّفًا ثابتًا خاصًا بيك من أول إصدار، وزيد رقم الإصدار بكل تحديث. افحص متطلبات Google Play الحالية قبل الرفع.

## Build and sign from the terminal

Use the Windows distribution or substitute `node cli/tohi.cjs` from this checkout for `tohi`. Install JDK 17 or 21 on PATH and set ANDROID_HOME to an SDK containing platforms/android-35 and build-tools/35.0.0. For AAB, set TOHI_BUNDLETOOL to the absolute path of Google's standalone bundletool JAR or place it at ~/.tohi/bundletool.jar. Tested bundletool 1.18.3 SHA-256 is `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`.

For a new app, run `tohi signing init` once. This creates ~/.tohi/upload.p12 with alias tohi-upload and refuses to overwrite an existing file. Back up the key and password separately. On Windows, `tohi signing remember` protects the password for the current user via DPAPI for the default keystore. Use only on a trusted account. Run `tohi signing forget` to remove the stored password.

For an existing app use its original key or its registered Play upload key. Set TOHI_KEYSTORE to the JKS or PKCS12 path and TOHI_KEY_ALIAS to the alias. Supply TOHI_STORE_PASS via a secret manager or the environment. Set TOHI_KEY_PASS only if the key has a different password. Environment secrets can be inherited by child processes. Do not put them into project files, command arguments, or Git. In CI inject secrets only into trusted release jobs. For a custom keystore or a non-Windows host, use environment variables each session.

```sh
tohi build main.tohi -t aab --release --id org.example.myapp --version-code 2 --version-name 1.1 -o v2.aab
tohi build main.tohi -t apk --release --id org.example.myapp --version-code 2 --version-name 1.1 -o v2.apk
```

Use a unique lowercase application ID, keep it stable and increment the version code for updates. Defaults derive from the source filename with version 1 / 1.0. Existing files are never overwritten. The APK uses apksigner. AAB uses aapt2 protobuf resources, bundletool, JAR signing and strict signature validation. The APK without --release keeps debug signing. An AAB requires --release. The --fast flag checks compilation only. No signing, packaging or publication occurs in fast mode.

These apps run bundled TOHI bytecode in an offline Android WebView, minimum API 24, target API 35. Online libraries are unavailable. Check current Play target SDK, signing and policy requirements separately. With Play App Signing, the upload key and the key used for installed Play apps may differ.
