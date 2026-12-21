# Dimmi

Guía de viaje (PWA) de arquitectura, historia y comida. Este repositorio es el **sitio oficial**:
GitHub Pages publica la rama `main` en https://mauro26289-ui.github.io/ArchiSpotter/

## Cómo se actualiza
La app se desarrolla en el repositorio **ArchiSpotter-Test** (versión DEV en `/preview/` y beta para
testers en `/beta/`). Cuando una versión está lista para todos, se copia acá con:

    scripts/sync-production.sh <checkout de este repositorio>     (se corre desde ArchiSpotter-Test)

Ese script reemplaza los archivos de la app y deja intacto lo que vive solo acá: las audioguías
(`audio/`), sus guiones (`narrations/`), el generador (`scripts/generate_audio.py`) y los workflows.
Después se prueban y se sube con un pull request.

## Audioguías (ElevenLabs)
- `narrations/*.json`: guiones revisados en es / en / it.
- Workflow **Generate ArchiSpotter audioguides** (manual, con `dry_run` por defecto): genera los MP3 con la
  clave `ELEVENLABS_API_KEY` guardada en los secretos del repositorio.
- La app reproduce los MP3 de `audio/` (`<monumento>-<idioma>.mp3`).

## Instalar en el celular
- iPhone: abrir con Safari → Compartir → Añadir a pantalla de inicio.
- Android: abrir con Chrome → menú → Instalar aplicación.

Contacto: contact.dimmi.dev@gmail.com
