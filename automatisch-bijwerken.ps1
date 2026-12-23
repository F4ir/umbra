# Laat Umbra zichzelf elke dag bijwerken. Aanzetten: .\automatisch-bijwerken.ps1    Uitzetten: .\automatisch-bijwerken.ps1 -Uit
param([switch]$Uit)
$naam = 'Umbra bijwerken'
if ($Uit) { Unregister-ScheduledTask -TaskName $naam -Confirm:$false; 'Automatisch bijwerken staat uit.'; return }
$node = (Get-Command node -ErrorAction Stop).Source
$script = Join-Path $PSScriptRoot 'build\auto.mjs'
$actie = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" -Argument "--headless `"$node`" `"$script`"" -WorkingDirectory $PSScriptRoot
$wanneer = New-ScheduledTaskTrigger -Daily -At '13:00'
$hoe = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 20) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $naam -Action $actie -Trigger $wanneer -Settings $hoe -Description 'Haalt de nieuwste regels en motor voor Umbra op, test die en zet ze klaar.' -Force | Out-Null
'Automatisch bijwerken staat aan, elke dag om 13:00 of zodra je pc daarna aangaat.'
