# Ofertas de pega FA

Página con las ofertas laborales que se comparten en el grupo de WhatsApp "Ofertas de pega FA".

Tiene dos pestañas:

- **Consolidado de ofertas** (`index.html`): lee los datos de `ofertas.json`, con buscador, filtros por área y región, calendario de cierres y en rojo lo que cierra en menos de 3 días.
- **Página consolidado Karen Mariángel** (`karen.html`): la página que armó Karen pensando en la gente neurodivergente. Está tal cual la compartió, solo se le agregó la barra de pestañas arriba.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | La página del consolidado. No hay que tocarla para actualizar |
| `karen.html` | La página de Karen |
| `ofertas.json` | Los datos. **Es lo único que se cambia al actualizar** |
| `actualizar.py` | Lee el Excel y genera `ofertas.json` |

## Publicar en GitHub Pages (una sola vez)

1. Crear un repositorio nuevo en GitHub, por ejemplo `ofertas-pega-fa`. Tiene que ser público para que Pages sea gratis.
2. Subir `index.html`, `karen.html`, `ofertas.json`, `actualizar.py` y este README (botón **Add file → Upload files**).
3. Ir a **Settings → Pages**, en *Source* elegir **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guardar.
4. En un par de minutos queda en `https://TU-USUARIO.github.io/ofertas-pega-fa/`.

## Actualizar las ofertas

1. Actualizar la planilla como siempre (la de Drive sigue siendo la principal).
2. Descargarla como Excel y dejarla en esta carpeta con el nombre `ofertas.xlsx`.
3. Correr:

   ```
   pip install openpyxl
   python actualizar.py
   ```

   La primera línea es solo la primera vez. El script avisa cuántas ofertas encontró y cuántas quedaron sin región.
4. Subir el `ofertas.json` nuevo al repositorio (**Add file → Upload files**, reemplaza el anterior). La página se actualiza sola en uno o dos minutos.

El script busca las pestañas `Ofertas`, `Portales y recursos` y `Links sin detalle` con los mismos encabezados que tiene ahora la planilla. Si se cambia el nombre de una columna, hay que cambiarlo también en `actualizar.py`.

La región se adivina a partir de las columnas *Lugar* e *Institución*. Si una ciudad no la reconoce, se puede agregar en la lista `REGIONES` al principio del script.

## Probar en el computador

Si abres `index.html` con doble clic, el navegador no deja leer `ofertas.json`. Para probar antes de subir:

```
python -m http.server
```

y abrir `http://localhost:8000` en el navegador.
