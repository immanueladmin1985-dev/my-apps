@echo off
rem 윈도우에 들어 있는 컴파일러로 selah-bridge.exe 를 만듭니다. 새로 설치할 것이 없습니다.
chcp 65001 >nul
cd /d "%~dp0"
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" set CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe
if not exist "%CSC%" (echo 컴파일러를 찾지 못했습니다. & exit /b 1)
"%CSC%" /nologo /codepage:65001 /optimize+ /target:exe /platform:anycpu /r:System.Core.dll /r:System.Web.Extensions.dll /out:selah-bridge.exe Core.cs Win.cs Songs.cs Bridge.cs
if errorlevel 1 exit /b 1
echo 만들었습니다: selah-bridge.exe
