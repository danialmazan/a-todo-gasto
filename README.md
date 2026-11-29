# A todo gasto

Explorador interactivo del gasto público en España (gasto consolidado de las Administraciones Públicas, SEC 2010, COFOG) y su comparación con Europa.

- Plan acordado: [docs/PLAN.md](docs/PLAN.md)
- Metodología: [docs/METODOLOGIA.md](docs/METODOLOGIA.md)
- Auditoría de datos: [docs/DATA_AUDIT.md](docs/DATA_AUDIT.md)

## Web

Node 24+.

```bash
npm install
npm run dev        # http://127.0.0.1:5173/a-todo-gasto/
npm test           # Vitest + tests del pipeline
npm run test:e2e   # build + Playwright con axe (usa el Chrome instalado)
npm run build      # dist/ (ES en /, EN en /en/)
npm run social     # public/social*.png y .local/catalogue/a-todo-gasto-lead.png (Chrome headless)
npm run flags      # copia las banderas necesarias a public/flags
npm run data       # pipeline de datos (equivale al comando de abajo)
```

## Datos

Requiere solo Python 3.9+ (biblioteca estándar).

```bash
# Descarga (con caché en data/raw), calcula, valida y exporta a public/data
python3 -I -c 'import sys;sys.path.insert(0,".");from pipeline.build import run;sys.exit(run())'

# Forzar nueva descarga (p. ej. tras la publicación de IGAE)
ATG_HTTP_MODE=refresh python3 -I -c 'import sys;sys.path.insert(0,".");from pipeline.build import run;sys.exit(run())'

# Tests
python3 -I -c 'import sys,unittest;sys.path.insert(0,".");r=unittest.main(module=None,argv=["x","discover","-s","pipeline/tests","-t","."],exit=False);sys.exit(not r.result.wasSuccessful())'
```

| Ruta | Contenido |
|---|---|
| `data/raw/` | Descargas originales (fuera de git) + `downloads.jsonl` con URL, tamaño y SHA-256 |
| `data/sources.lock.json` | Tablas, claves y marca `updated` de cada fuente usada |
| `public/data/*.json` | Datos para el frontend: `meta`, `spain`, `europe`, `europe_groups`, `context` |
| `public/data/csv/` | CSV descargables con las siete métricas |
| `reports/validation.md` | Resultado de las validaciones |
| `reports/igae_vs_eurostat.csv` | Comparación IGAE ↔ Eurostat para España |

`python3 -I` aísla el intérprete del directorio de trabajo; los ficheros descargados nunca se ejecutan.

## Bocetos de diseño

`design/bocetos.html` (necesita servidor local por el fichero de datos adjunto):

```bash
python3 -m http.server 5180 --bind 127.0.0.1 --directory design
```

Abrir `http://127.0.0.1:5180/bocetos.html`.
