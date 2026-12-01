$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$projectRoot = Split-Path -Parent $PSScriptRoot
$scripts = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $projectRoot 'data/audio-scripts.json') | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $voice = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1
  if (!$voice) { throw 'An English Windows speech voice is required.' }
  $synth.SelectVoice($voice.VoiceInfo.Name)
  $synth.Rate = -1
  foreach ($item in $scripts.PSObject.Properties) {
    $synth.SetOutputToWaveFile((Join-Path $projectRoot "public/demo-assets/$($item.Name).wav"))
    $synth.Speak([string]$item.Value)
  }
} finally { $synth.Dispose() }
Write-Output 'Created four synthetic practice audio tracks from the original scripts.'
