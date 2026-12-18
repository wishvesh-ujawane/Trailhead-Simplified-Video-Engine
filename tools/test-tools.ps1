# Smoke test for the five video tools (Remotion, HyperFrames, FFmpeg, Whisper, yt-dlp).
# Usage (from the repo root):  powershell -ExecutionPolicy Bypass -File tools\test-tools.ps1
# Optional: -Skip yt-dlp,whisper   to skip steps by name.
# Output goes to tools\test-output\ (git-ignored). See SETUP.md.
param([string[]]$Skip = @())

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $PSScriptRoot 'test-output'
$venv = Join-Path $root '.venv\Scripts'
$bin = Join-Path $root 'node_modules\.bin'

# Pick up PATH changes from installers (FFmpeg) without restarting the terminal.
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$env:NODE_USE_ENV_PROXY = '1'
$env:HYPERFRAMES_NO_TELEMETRY = '1'
$env:PYTHONIOENCODING = 'utf-8'

Set-Location $root
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out | Out-Null

$results = New-Object System.Collections.Generic.List[object]

# Runs a native program, appends its output to a log file and throws on a non-zero exit code.
function Invoke-Tool([string]$Log, [string]$Exe, [string[]]$ArgList) {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $Exe @ArgList *>&1 | ForEach-Object { "$_" } | Out-File -FilePath $Log -Append -Encoding utf8
  $code = $LASTEXITCODE
  $ErrorActionPreference = $prev
  if ($code -ne 0) { throw "$(Split-Path $Exe -Leaf) exited with code $code - see $Log" }
}

function Get-Duration([string]$File) {
  if (-not (Test-Path $File)) { throw "missing output: $File" }
  [double](& ffprobe -v error -show_entries format=duration -of csv=p=0 $File)
}

function Assert-Duration([string]$File, [double]$Expected, [double]$Tolerance = 0.15) {
  $d = Get-Duration $File
  if ([math]::Abs($d - $Expected) -gt $Tolerance) { throw "$(Split-Path $File -Leaf) is $d s, expected $Expected s" }
  $d
}

function Test-Step([string]$Name, [scriptblock]$Body) {
  if ($Skip -contains $Name) { $results.Add([pscustomobject]@{ Tool = $Name; Result = 'SKIP'; Detail = '' }); return }
  Write-Host "== $Name" -ForegroundColor Cyan
  $sw = [Diagnostics.Stopwatch]::StartNew()
  try {
    $detail = & $Body
    $results.Add([pscustomobject]@{ Tool = $Name; Result = 'PASS'; Detail = "$detail ($([int]$sw.Elapsed.TotalSeconds) s)" })
    Write-Host "   PASS  $detail" -ForegroundColor Green
  } catch {
    $results.Add([pscustomobject]@{ Tool = $Name; Result = 'FAIL'; Detail = "$_" })
    Write-Host "   FAIL  $_" -ForegroundColor Red
  }
}

# 1. Remotion: render the first 3 seconds of the first video in videos/.
Test-Step 'remotion' {
  $video = Get-ChildItem (Join-Path $root 'videos') -Directory | Sort-Object Name | Select-Object -First 1
  if (-not $video) { throw 'no video folder in videos/' }
  $spec = Get-Content (Join-Path $video.FullName 'video.json') -Raw | ConvertFrom-Json
  $fps = if ($spec.fps) { [int]$spec.fps } else { 30 }
  $log = Join-Path $out 'remotion.log'
  Invoke-Tool $log 'node' @('engine/cli.ts', 'sync')
  $file = Join-Path $out 'remotion-3s.mp4'
  Invoke-Tool $log (Join-Path $bin 'remotion.cmd') @('render', 'src/index.ts', $video.Name, $file, "--frames=0-$(3 * $fps - 1)", '--log=error')
  $d = Assert-Duration $file 3
  "$($video.Name) -> remotion-3s.mp4, $d s"
}

# 2. HyperFrames: scaffold a portrait project, replace it with a 3-second GSAP animation, render it.
Test-Step 'hyperframes' {
  $log = Join-Path $out 'hyperframes.log'
  $project = Join-Path $out 'hyperframes-test'
  Push-Location $out
  try {
    Invoke-Tool $log (Join-Path $bin 'hyperframes.cmd') @('init', 'hyperframes-test', '--example', 'blank', '--resolution', 'portrait', '--non-interactive', '--skip-skills')
  } finally { Pop-Location }
  $html = @'
<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1080px; height: 1920px; overflow: hidden; background: #032d60; }
      #title { position: absolute; top: 820px; width: 1080px; text-align: center; color: #fff; font: 700 96px sans-serif; }
      #bar { position: absolute; top: 1000px; left: 140px; width: 0; height: 16px; background: #00a1e0; border-radius: 8px; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="3" data-width="1080" data-height="1920">
      <h1 id="title" class="clip" data-start="0" data-duration="3" data-track-index="0">HyperFrames OK</h1>
      <div id="bar" class="clip" data-start="0" data-duration="3" data-track-index="1"></div>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.fromTo("#title", { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0);
      tl.fromTo("#bar", { width: 0 }, { width: 800, duration: 2.5, ease: "none" }, 0.3);
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
'@
  Set-Content -Path (Join-Path $project 'index.html') -Value $html -Encoding UTF8
  $file = Join-Path $out 'hyperframes-3s.mp4'
  Push-Location $project
  try {
    Invoke-Tool $log (Join-Path $bin 'hyperframes.cmd') @('render', '-o', $file, '--quality', 'draft', '--quiet')
  } finally { Pop-Location }
  $d = Assert-Duration $file 3
  "hyperframes-3s.mp4, $d s"
}

# 3. FFmpeg: make test speech (Windows TTS), cut it to exactly 5 s, then join the 3-second
#    clips and mix the speech with a quiet tone into one exported MP4.
Test-Step 'ffmpeg' {
  $log = Join-Path $out 'ffmpeg.log'
  $speech = Join-Path $out 'speech.wav'
  $tts = "Add-Type -AssemblyName System.Speech; `$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; `$s.Rate = -1; `$s.SetOutputToWaveFile('$speech'); `$s.Speak('Salesforce Flow and Apex both automate business logic. Start with Flow, and switch to Apex when you need full control.'); `$s.Dispose()"
  Invoke-Tool $log 'powershell.exe' @('-NoProfile', '-NonInteractive', '-Command', $tts)
  $cut = Join-Path $out 'speech-5s.wav'
  Invoke-Tool $log 'ffmpeg' @('-v', 'error', '-y', '-i', $speech, '-t', '5', '-ar', '16000', '-ac', '1', $cut)
  [void](Assert-Duration $cut 5 0.05)
  $clips = @(@((Join-Path $out 'remotion-3s.mp4'), (Join-Path $out 'hyperframes-3s.mp4')) | Where-Object { Test-Path $_ })
  if ($clips.Count -eq 0) {
    $clips = @((Join-Path $out 'testsrc-3s.mp4'))
    Invoke-Tool $log 'ffmpeg' @('-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=1080x1920:rate=30:duration=3', '-pix_fmt', 'yuv420p', $clips[0])
  }
  $n = $clips.Count
  $ffArgs = @('-v', 'error', '-y')
  foreach ($c in $clips) { $ffArgs += @('-i', $c) }
  $ffArgs += @('-i', $cut, '-f', 'lavfi', '-i', "sine=frequency=440:duration=$(3 * $n)")
  $vin = (0..($n - 1) | ForEach-Object { "[$($_):v]scale=1080:1920,fps=30,setsar=1[v$_]" }) -join ';'
  $vcat = (0..($n - 1) | ForEach-Object { "[v$_]" }) -join ''
  $filter = "$vin;${vcat}concat=n=${n}:v=1:a=0[v];[$($n + 1):a]volume=0.05[tone];[$($n):a][tone]amix=inputs=2:duration=longest:normalize=0[a]"
  $file = Join-Path $out 'ffmpeg-mix.mp4'
  $ffArgs += @('-filter_complex', $filter, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', $file)
  Invoke-Tool $log 'ffmpeg' $ffArgs
  $d = Assert-Duration $file (3 * $n) 0.2
  $streams = (& ffprobe -v error -show_entries stream=codec_type -of csv=p=0 $file) -join ','
  if ($streams -notmatch 'video' -or $streams -notmatch 'audio') { throw "ffmpeg-mix.mp4 streams: $streams" }
  "speech-5s.wav (5.0 s) + ffmpeg-mix.mp4 ($n clips joined, audio mixed, $d s)"
}

# 4. Whisper: transcribe the 5-second speech with word-level timestamps.
Test-Step 'whisper' {
  $log = Join-Path $out 'whisper.log'
  $cut = Join-Path $out 'speech-5s.wav'
  if (-not (Test-Path $cut)) { throw 'speech-5s.wav missing (the ffmpeg step makes it)' }
  Invoke-Tool $log (Join-Path $venv 'whisper.exe') @($cut, '--model', 'base.en', '--language', 'en', '--word_timestamps', 'True', '--output_format', 'all', '--output_dir', $out, '--fp16', 'False', '--verbose', 'False')
  $json = Get-Content (Join-Path $out 'speech-5s.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $words = @($json.segments | ForEach-Object { $_.words })
  if ($words.Count -lt 5) { throw "only $($words.Count) words transcribed" }
  if ($json.text -notmatch '(?i)flow') { throw "unexpected transcript: $($json.text)" }
  $first = $words[0]
  "$($words.Count) words, first '$($first.word.Trim())' $($first.start)-$($first.end) s: '$($json.text.Trim())'"
}

# 5. yt-dlp: download "Me at the zoo" (19 s, the first YouTube video) at 360p.
Test-Step 'yt-dlp' {
  $log = Join-Path $out 'yt-dlp.log'
  Invoke-Tool $log (Join-Path $venv 'yt-dlp.exe') @('-f', '18/b', '--no-playlist', '-o', (Join-Path $out 'yt-dlp-test.%(ext)s'), 'https://www.youtube.com/watch?v=jNQXAC9IVRw')
  $file = Get-ChildItem $out -Filter 'yt-dlp-test.*' | Select-Object -First 1
  if (-not $file) { throw 'no file downloaded' }
  $d = Get-Duration $file.FullName
  if ($d -lt 15) { throw "download is only $d s" }
  "$($file.Name), $([math]::Round($file.Length / 1KB)) KB, $d s"
}

Write-Host ''
$results | Format-Table -AutoSize -Wrap
if ($results | Where-Object Result -eq 'FAIL') { exit 1 }
