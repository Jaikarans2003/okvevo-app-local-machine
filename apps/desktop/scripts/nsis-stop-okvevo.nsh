; Stop only processes whose executable lives inside this OkVevo install folder
; before NSIS replaces files. Other programs are left alone.
!macro customCheckAppRunning
  InitPluginsDir
  File "/oname=$PLUGINSDIR\nsis-stop-okvevo.ps1" "${PROJECT_DIR}\scripts\nsis-stop-okvevo.ps1"
  nsExec::ExecToLog '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$PLUGINSDIR\nsis-stop-okvevo.ps1" -InstallDir "$INSTDIR"'
  Pop $0
  Sleep 1500
!macroend
