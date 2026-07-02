# Guía para subir BildyApp API a GitHub sin problemas

## 1. Comprobar que no se suben secretos

Antes de hacer commit, confirma que `.env` no existe en el proyecto que vas a subir o que está ignorado por Git:

```powershell
dir -Force
Get-Content .gitignore
```

El `.gitignore` debe incluir:

```gitignore
node_modules/
.env
uploads/*
!uploads/.gitkeep
npm-debug.log*
```

Si `.env` aparece en `git status`, no sigas. Ejecuta:

```powershell
git rm --cached .env
```

En este proyecto seguro para GitHub se ha eliminado `.env` y se mantiene `.env.example`.

## 2. Comprobar que el proyecto funciona antes del commit

```powershell
npm install --no-audit --no-fund
npm run check
npm run dev
```

En otra pestaña o en Thunder Client:

```http
GET http://localhost:3000/health
```

Respuesta esperada:

```json
{
  "success": true,
  "status": "ok",
  "db": "connected"
}
```

## 3. Inicializar Git

```powershell
git init
git status
```

## 4. Primer commit

```powershell
git add .
git commit -m "feat: complete BildyApp API"
```

## 5. Crear repositorio en GitHub

En GitHub crea un repositorio nuevo, por ejemplo:

```text
bildyapp-api
```

No marques la opción de crear README si ya vas a subir este proyecto con `README.md`.

## 6. Conectar y subir

Sustituye `TU_USUARIO` por tu usuario real de GitHub:

```powershell
git branch -M main
git remote add origin https://github.com/TU_USUARIO/bildyapp-api.git
git push -u origin main
```

Si GitHub pide iniciar sesión, usa el login del navegador o un token personal.

## 7. Comprobar en GitHub

En la web de GitHub revisa que estén estos elementos:

```text
src/
tests/
.github/workflows/test.yml
Dockerfile
docker-compose.yml
.env.example
README.md
docs/
```

Y que NO estén:

```text
.env
node_modules/
uploads con archivos reales
```

## 8. Si subiste .env por error

1. Borra `.env` del repositorio.
2. Cambia la contraseña del usuario de MongoDB Atlas.
3. Genera nuevos JWT secrets.
4. Haz commit de limpieza.

Para producción o entrega, las credenciales que se han visto en capturas o chat deben considerarse expuestas y conviene rotarlas.

## Nota sobre package-lock

Este paquete está preparado para usar `npm install` tanto en local como en GitHub Actions. Por eso el workflow usa `npm install --no-audit --no-fund` en vez de `npm ci`.
