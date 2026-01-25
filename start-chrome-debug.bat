@echo off
REM Close any existing Chrome processes
taskkill /F /IM chrome.exe >nul 2>&1
timeout /t 2 /nobreak

REM Start Chrome with remote debugging
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --new-window https://example.com

REM Give Chrome time to start
timeout /t 3 /nobreak

REM Test the connection
powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://localhost:9222/json' -TimeoutSec 2; Write-Host 'Chrome DevTools is listening on port 9222' } catch { Write-Host 'Chrome DevTools not responding yet' }"
