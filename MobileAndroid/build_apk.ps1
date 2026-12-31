$ErrorActionPreference = "Stop"
$proj = "C:\Users\Admin\.gemini\antigravity\scratch\aether-blade-3d\MobileAndroid"
$root = "C:\Users\Admin\.gemini\antigravity\scratch\aether-blade-3d"
$www  = "$root\public"

$sharedMobile = "C:\Users\Admin\.gemini\antigravity\scratch\aether-vanguard\MobileAndroid"
$tc   = "C:\Users\Admin\.gemini\antigravity\brain\cf78717e-7e1d-40f1-af46-a6fa9e7350d3\scratch\android-tc"
$sdk  = "$sharedMobile\.sdk"
$ks   = "$sharedMobile\aether-release.keystore"
$pack = "$sharedMobile\pack_assets_posix.py"

$jdk = "$tc\jdk\bin"
$bt  = "$sdk\build-tools\34.0.0"
$jar = "$sdk\platforms\android-34\android.jar"

$env:JAVA_HOME = "$tc\jdk"
$env:PATH = "$jdk;$bt;$env:PATH"

$build = "$proj\build"
if (Test-Path $build) { Remove-Item $build -Recurse -Force }
New-Item -ItemType Directory -Force -Path "$build\res_compiled", "$build\gen", "$build\obj", "$build\dex", "$build\assets\www", "$proj\res\mipmap-xxxhdpi" | Out-Null

# Reuse crisp Kael launcher icon
Copy-Item "$sharedMobile\res\mipmap-xxxhdpi\ic_launcher.png" "$proj\res\mipmap-xxxhdpi\ic_launcher.png" -Force

Write-Host "0/6 Staging Aether Blade 3D bundled local assets..."
$dstWww = "$build\assets\www"
Copy-Item "$www\*" "$dstWww" -Recurse -Force
$stagedMB = [math]::Round(((Get-ChildItem $dstWww -Recurse -File | Measure-Object Length -Sum).Sum / 1MB), 2)
Write-Host "    Staged 3D assets: $stagedMB MB"

Write-Host "1/6 Compiling Android resources (aapt2 compile)..."
& "$bt\aapt2.exe" compile --dir "$proj\res" -o "$build\res_compiled\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Host "2/6 Linking AndroidManifest + resources (aapt2 link)..."
& "$bt\aapt2.exe" link -o "$build\unsigned.apk" `
  --manifest "$proj\AndroidManifest.xml" `
  -I "$jar" `
  --java "$build\gen" `
  --min-sdk-version 24 `
  --target-sdk-version 34 `
  --version-code 1 `
  --version-name "1.0.0-Genshin3D" `
  "$build\res_compiled\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Host "3/6 Compiling Java sources (javac)..."
$javaFiles = @(Get-ChildItem -Recurse "$proj\src" -Filter "*.java" | Select-Object -ExpandProperty FullName) + @(Get-ChildItem -Recurse "$build\gen" -Filter "*.java" | Select-Object -ExpandProperty FullName)
& "$jdk\javac.exe" -source 11 -target 11 -classpath "$jar" -d "$build\obj" @javaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Host "4/6 Converting bytecode to Android DEX (d8)..."
$classFiles = Get-ChildItem -Recurse "$build\obj" -Filter "*.class" | Select-Object -ExpandProperty FullName
& "$bt\d8.bat" --min-api 24 --lib "$jar" --output "$build\dex" @classFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Write-Host "5/6 Packaging classes.dex + POSIX forward-slash assets & zipaligning..."
& "$jdk\jar.exe" uf "$build\unsigned.apk" -C "$build\dex" classes.dex
if ($LASTEXITCODE -ne 0) { throw "jar uf failed" }

python "$pack" "$build\unsigned.apk" "$build\assets"
if ($LASTEXITCODE -ne 0) { throw "pack_assets_posix.py failed" }

& "$bt\zipalign.exe" -f -p 4 "$build\unsigned.apk" "$build\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Write-Host "6/6 Signing & verifying AetherBlade3D-Online.apk (apksigner)..."
$finalApk = "$root\AetherBlade3D-Online.apk"
& "$bt\apksigner.bat" sign --ks "$ks" --ks-pass pass:aether2026 --key-pass pass:aether2026 --ks-key-alias "aether" --out "$finalApk" "$build\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

& "$bt\apksigner.bat" verify --verbose "$finalApk"
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

# Also serve APK right from http://localhost:5066/AetherBlade3D-Online.apk for 1-click phone download!
Copy-Item "$finalApk" "$www\AetherBlade3D-Online.apk" -Force
$len = (Get-Item "$finalApk").Length
$mb = [math]::Round($len / 1MB, 2)
Write-Host "============================================================"
Write-Host "SUCCESS! AetherBlade3D-Online.apk BUILT ($mb MB / $len bytes)"
Write-Host "Path: $finalApk"
Write-Host "============================================================"
