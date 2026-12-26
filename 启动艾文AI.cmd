@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 22 or later.
 pause
 exit /b 1
)
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $url='http://127.0.0.1:17643'; function Get-AlvinStatus { try { Invoke-RestMethod -Uri ($url+'/api/status') -TimeoutSec 2 } catch { return $null } }; $status=Get-AlvinStatus; if (!$status) { $node=(Get-Command node.exe).Source; Start-Process -FilePath $node -ArgumentList 'alvin-server.cjs' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden; for($i=0;$i -lt 10 -and !$status;$i++){ Start-Sleep -Milliseconds 350; $status=Get-AlvinStatus } }; if ($status.app -ne 'Alvin') { throw 'Cannot start Alvin on port 17643.' }; Start-Process -FilePath ($url+'/')"
if errorlevel 1 pause
endlocal
