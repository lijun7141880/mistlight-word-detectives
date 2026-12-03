param(
  [Parameter(Mandatory = $true)][string]$Manifest,
  [Parameter(Mandatory = $true)][string]$OutDir
)

Add-Type -AssemblyName System.Speech
$items = Get-Content -Raw -Encoding UTF8 $Manifest | ConvertFrom-Json

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $synth.SelectVoice('Microsoft Zira Desktop')
} catch {
  $en = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1
  if ($en) { $synth.SelectVoice($en.VoiceInfo.Name) }
}
$synth.Rate = -1
$synth.Volume = 100
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

foreach ($item in $items) {
  $file = Join-Path $OutDir ($item.id + '.wav')
  $dir = Split-Path $file -Parent
  if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $synth.SetOutputToWaveFile($file, $format)
  if ($item.ssml) { $synth.SpeakSsml([string]$item.ssml) } else { $synth.Speak([string]$item.text) }
  $synth.SetOutputToNull()
}

$synth.Dispose()
Write-Output ("generated " + $items.Count + " wav files")
