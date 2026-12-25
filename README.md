# Mis gastos

Web personal que lee facturas y tickets en el propio dispositivo, muestra los gastos en gráficos y mantiene al día un Excel.

https://gonfa1999.github.io/mis-gastos/

**Aquí solo está el código.** Las facturas, los datos y el Excel se guardan en un repositorio privado aparte, indicado en `config.js`. No subas aquí facturas ni claves.

## Publicarla

Settings > Pages > "Deploy from a branch", rama `main`, carpeta `/ (root)`.

## Conectarla

1. Crea en GitHub una clave de tipo "fine-grained" con acceso solo al repositorio privado de datos y el permiso Contents en "Read and write".
2. En la web, entra en Ajustes y pégala. Se guarda solo en ese navegador.

## Componentes de terceros

Tesseract.js, PDF.js y SheetJS (licencia Apache 2.0), y las tipografías Inter y Outfit (SIL OFL 1.1).
