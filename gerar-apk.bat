@echo off
chcp 65001 >nul
title Meu Norte - Gerar APK
cd /d "%~dp0"

rem O projeto nao usa Git; isso permite ao EAS enviar a pasta mesmo assim
rem (respeitando o .gitignore).
set EAS_NO_VCS=1

echo ==================================================
echo   Meu Norte - gerar APK (EAS Build, nuvem do Expo)
echo ==================================================
echo.

if not exist node_modules (
  echo [1/3] Instalando dependencias...
  call npm install || goto :erro
) else (
  echo [1/3] Dependencias ja instaladas.
)

echo.
echo [2/3] Verificando login no Expo...
call npx -y eas-cli@latest whoami >nul 2>&1
if errorlevel 1 (
  echo Voce ainda nao esta logado. Digite o usuario/e-mail e a senha do expo.dev:
  call npx -y eas-cli@latest login || goto :erro
)

echo.
echo [3/3] Enviando para compilar (leva de 10 a 20 minutos)...
echo No fim aparece um link e um QR code para baixar o APK.
echo.
call npx -y eas-cli@latest build --platform android --profile preview || goto :erro

echo.
echo Pronto! Abra o link acima no celular (ou leia o QR code) para baixar e instalar.
echo Os builds tambem ficam em https://expo.dev, na pagina do projeto.
pause
exit /b 0

:erro
echo.
echo Algo deu errado. Leia a mensagem acima.
pause
exit /b 1
