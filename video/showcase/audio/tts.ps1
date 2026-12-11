# narration.json 의 문장을 Windows 한국어 음성(Heami, OneCore)으로 wav 파일로 만듭니다.
# 실행: powershell -ExecutionPolicy Bypass -File tts.ps1 [-Json narration_mobile.json]   (결과: audio/voice/<id>.wav)
param([string]$Rate = '1.08', [string]$Json = 'narration.json')
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$outDir = Join-Path $here 'voice'
New-Item -ItemType Directory -Force $outDir | Out-Null
$lines = Get-Content (Join-Path $here $Json) -Raw -Encoding UTF8 | ConvertFrom-Json

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Op($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(); $task.Result }

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -eq 'ko-KR' } | Select-Object -First 1
$synth.Voice = $voice
$synth.Options.SpeakingRate = [double]$Rate
$synth.Options.AudioPitch = 1.0
Write-Host "voice: $($voice.DisplayName)"

foreach ($l in $lines) {
  $stream = Wait-Op ($synth.SynthesizeTextToStreamAsync($l.text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $size = [uint32]$stream.Size
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Wait-Op ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  [IO.File]::WriteAllBytes((Join-Path $outDir "$($l.id).wav"), $bytes)
  Write-Host "$($l.id)  $($l.text)"
}
