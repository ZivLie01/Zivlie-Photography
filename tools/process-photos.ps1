# 摄影作品集照片处理脚本
# 功能：
#   1. 读取源文件夹内所有 JPG 的 EXIF 拍摄日期，按日期分组
#   2. 生成网页用展示图（长边 2000px）和缩略图（长边 900px）
#   3. 生成 assets/photos.js 清单文件供前端渲染
#
# 用法：powershell -ExecutionPolicy Bypass -File .\tools\process-photos.ps1
# 重新运行会自动跳过已生成的文件（幂等）。

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$srcDir      = 'E:\小列文件\高中回忆\Lr_ZJJ_Edit'
$photoDir    = Join-Path $projectRoot 'assets\photos'
$thumbDir    = Join-Path $projectRoot 'assets\thumbs'

$fullMax  = 2000
$thumbMax = 900
$fullQuality  = 82
$thumbQuality = 76

if (-not (Test-Path $srcDir)) { throw "找不到源照片文件夹：$srcDir" }

# ---------- EXIF：读取拍摄时间 ----------
function Get-DateTimeOriginal([string]$path) {
  $fs = [System.IO.File]::OpenRead($path)
  try {
    $buf = New-Object byte[] 262144
    $n = $fs.Read($buf, 0, $buf.Length)
    $s = [System.Text.Encoding]::ASCII.GetString($buf, 0, $n)
    $idx = $s.IndexOf("Exif`0`0")
    if ($idx -lt 0) { return $null }
    $tiff = $idx + 6
    if (($tiff + 8) -gt $n) { return $null }
    $le = ($buf[$tiff] -eq 0x49)
    $read16 = {
      param($off)
      if (($off + 1) -ge $n) { return 0 }
      $b1 = $buf[$off]; $b2 = $buf[$off + 1]
      if ($le) { return ($b2 * 256 + $b1) } else { return ($b1 * 256 + $b2) }
    }
    $read32 = {
      param($off)
      if (($off + 3) -ge $n) { return 0 }
      $b1 = $buf[$off]; $b2 = $buf[$off + 1]; $b3 = $buf[$off + 2]; $b4 = $buf[$off + 3]
      if ($le) { return ([long]$b4 * 16777216 + $b3 * 65536 + $b2 * 256 + $b1) }
      return ([long]$b1 * 16777216 + $b2 * 65536 + $b3 * 256 + $b4)
    }
    $magic = & $read16 ($tiff + 2)
    if ($magic -ne 0x2A) { return $null }
    $ifd0 = $tiff + (& $read32 ($tiff + 4))
    if (($ifd0 + 2) -gt $n) { return $null }
    $count = & $read16 $ifd0
    $exifPtr = 0
    for ($i = 0; $i -lt $count; $i++) {
      $e = $ifd0 + 2 + $i * 12
      if (($e + 11) -gt $n) { break }
      $tag = & $read16 $e
      if ($tag -eq 0x8769) { $exifPtr = & $read32 ($e + 8) }
    }
    if ($exifPtr -le 0) { return $null }
    $exifIfd = $tiff + $exifPtr
    if (($exifIfd + 2) -gt $n) { return $null }
    $ecount = & $read16 $exifIfd
    $dt = $null
    for ($i = 0; $i -lt $ecount; $i++) {
      $e = $exifIfd + 2 + $i * 12
      if (($e + 11) -gt $n) { break }
      $tag = & $read16 $e
      if ($tag -eq 0x9003 -or ($tag -eq 0x9004 -and $null -eq $dt)) {
        $cnt = & $read32 ($e + 4)
        if ($cnt -le 4) { $valOff = $e + 8 } else { $valOff = $tiff + (& $read32 ($e + 8)) }
        if (($valOff + [Math]::Min($cnt, 30)) -le $n) {
          $val = [System.Text.Encoding]::ASCII.GetString($buf, $valOff, [Math]::Min($cnt, 30))
          if ($val -match '\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}' -and $null -eq $dt) { $dt = $Matches[0] }
        }
      }
    }
    return $dt
  } catch { return $null } finally { $fs.Dispose() }
}

# ---------- 分组规则 ----------
$dayMap = [ordered]@{
  '2022:03:07' = @{ id = 'day1';       label = '周一'; date = '2022.03.07' }
  '2022:03:08' = @{ id = 'day2';       label = '周二'; date = '2022.03.08' }
  '2022:03:09' = @{ id = 'day3';       label = '周三'; date = '2022.03.09' }
  '2022:03:10' = @{ id = 'day4';       label = '周四'; date = '2022.03.10' }
  '2022:03:11' = @{ id = 'day5';       label = '周五'; date = '2022.03.11' }
}
$monthMap = [ordered]@{
  '2022:05' = @{ id = 'extra-may'; label = '五月番外'; date = '2022.05' }
  '2022:08' = @{ id = 'extra-sep'; label = '夏末番外'; date = '2022.08' }
  '2022:09' = @{ id = 'extra-sep'; label = '夏末番外'; date = '2022.09' }
  '2022:11' = @{ id = 'extra-nov'; label = '十一月番外'; date = '2022.11' }
}

function Get-GroupId([string]$dt) {
  if ($null -eq $dt) { return 'extra-other' }
  $day = $dt.Substring(0, 10)
  if ($dayMap.Contains($day)) { return $dayMap[$day].id }
  $mon = $dt.Substring(0, 7)
  if ($monthMap.Contains($mon)) { return $monthMap[$mon].id }
  return 'extra-other'
}

# ---------- 收集照片 ----------
$files = Get-ChildItem $srcDir -File -Filter *.jpg | Sort-Object Name
Write-Host ("发现 {0} 张照片" -f $files.Count)

$entries = foreach ($f in $files) {
  $dt = Get-DateTimeOriginal $f.FullName
  [pscustomobject]@{
    File      = $f
    DateTaken = $dt
    Group     = Get-GroupId $dt
  }
}

# ---------- 图片缩放 ----------
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }

function Get-ImageSize([string]$path) {
  $img = [System.Drawing.Image]::FromFile($path)
  try { return [pscustomobject]@{ w = $img.Width; h = $img.Height } }
  finally { $img.Dispose() }
}

function Resize-Save([string]$src, [string]$dst, [int]$maxEdge, [long]$quality) {
  $img = New-Object System.Drawing.Bitmap($src)
  try {
    $w = $img.Width; $h = $img.Height
    $scale = [Math]::Min(1.0, $maxEdge / [Math]::Max($w, $h))
    if ($scale -ge 1.0) {
      $nw = $w; $nh = $h
    } else {
      $nw = [int][Math]::Round($w * $scale)
      $nh = [int][Math]::Round($h * $scale)
    }
    $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
    try {
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.DrawImage($img, 0, 0, $nw, $nh)
      $g.Dispose()
      $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
      $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $quality)
      $bmp.Save($dst, $jpegCodec, $ep)
      $ep.Dispose()
    } finally { $bmp.Dispose() }
  } finally { $img.Dispose() }
  return [pscustomobject]@{ w = $nw; h = $nh }
}

function Get-CleanName([string]$name) {
  $base = [System.IO.Path]::GetFileNameWithoutExtension($name)
  $base = $base -replace '已增强-降噪', '' -replace '已增强-SR', '' -replace '已增强', '' -replace '降噪', ''
  $base = $base.Trim(' -_')
  if ($base -eq '') { $base = 'photo' }
  return ($base + '.jpg')
}

# ---------- 处理 ----------
$manifestGroups = [System.Collections.Generic.List[object]]::new()
$groupOrder = @('day1','day2','day3','day4','day5','extra-may','extra-sep','extra-nov','extra-other')
$failures = [System.Collections.Generic.List[string]]::new()
$processed = 0

foreach ($gid in $groupOrder) {
  $gItems = @($entries | Where-Object { $_.Group -eq $gid })
  if ($gItems.Count -eq 0) { continue }

  $info = $null
  foreach ($k in $dayMap.Keys) { if ($dayMap[$k].id -eq $gid) { $info = $dayMap[$k]; break } }
  if ($null -eq $info) {
    foreach ($k in $monthMap.Keys) { if ($monthMap[$k].id -eq $gid) { $info = $monthMap[$k]; break } }
  }
  if ($null -eq $info) { $info = @{ id = $gid; label = '其他'; date = '' } }

  $photos = [System.Collections.Generic.List[object]]::new()
  $gItems = @($gItems | Sort-Object DateTaken, @{Expression={$_.File.Name}; Ascending=$true})

  foreach ($it in $gItems) {
    $clean = Get-CleanName $it.File.Name
    $gDir = Join-Path $photoDir $gid
    $tDir = Join-Path $thumbDir $gid
    if (-not (Test-Path $gDir)) { New-Item -ItemType Directory -Path $gDir -Force | Out-Null }
    if (-not (Test-Path $tDir)) { New-Item -ItemType Directory -Path $tDir -Force | Out-Null }
    $fullPath = Join-Path $gDir $clean
    $thumbPath = Join-Path $tDir $clean
    try {
      if (-not (Test-Path $fullPath)) { $dims = Resize-Save $it.File.FullName $fullPath $fullMax $fullQuality }
      else { $dims = Get-ImageSize $fullPath }
      if (-not (Test-Path $thumbPath)) { Resize-Save $it.File.FullName $thumbPath $thumbMax $thumbQuality | Out-Null }
      $time = ''
      if ($it.DateTaken) { $time = $it.DateTaken.Substring(11, 5) }
      $photos.Add([ordered]@{
        name  = [System.IO.Path]::GetFileNameWithoutExtension($clean)
        time  = $time
        w     = [int]$dims.w
        h     = [int]$dims.h
        src   = 'assets/photos/' + $gid + '/' + $clean
        thumb = 'assets/thumbs/' + $gid + '/' + $clean
      })
      $processed++
      Write-Host ("[{0}/{1}] {2}" -f $processed, $entries.Count, $clean)
    } catch {
      $failures.Add($it.File.Name + ' :: ' + $_.Exception.Message)
      Write-Warning ("跳过 {0}：{1}" -f $it.File.Name, $_.Exception.Message)
    }
  }

  $manifestGroups.Add([ordered]@{
    id      = $gid
    label   = $info.label
    date    = $info.date
    photos  = $photos
  })
}

# ---------- 生成 photos.js ----------
$json = @{ groups = $manifestGroups } | ConvertTo-Json -Depth 6 -Compress
$js = 'window.PHOTO_MANIFEST = ' + $json + ';' + "`r`n"
$jsPath = Join-Path $projectRoot 'assets\photos.js'
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($jsPath, $js, $utf8)

Write-Host ''
Write-Host ("完成：成功 {0} 张，失败 {1} 张" -f $processed, $failures.Count)
if ($failures.Count -gt 0) { $failures | ForEach-Object { Write-Host ("  失败: " + $_) } }
Write-Host ("清单文件：{0}" -f $jsPath)
