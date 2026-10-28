# Santa Biblia RVR60 - Lector Bíblico Minimalista

Aplicación web de alto rendimiento y diseño minimalista sans-serif para la lectura y estudio de la Santa Biblia en su traducción Reina-Valera 1960. Incorpora navegación fluida mediante menú desplegable lateral, base de datos local para versículos favoritos e historial con respaldo JSON, búsqueda avanzada de texto completo y modos de lectura optimizados para descanso visual diurno y nocturno.

---

## Decisiones Críticas y Preferencias Confirmadas

> [!IMPORTANT]
> A continuación se resumen las especificaciones seleccionadas en la fase de clarificación previa al desarrollo:

- **Estilo Visual**: Diseño minimalista sans-serif contemporáneo (`Plus Jakarta Sans`), centrado en velocidad de carga, legibilidad limpia y ausencia de elementos superfluos.
- **Alcance de Funciones**: Enfocado exclusivamente en favoritos, historial reciente de capítulos leídos, navegación rápida y control de tipografía y espaciado.
- **Persistencia y Respaldo**: Almacenamiento local directo en el navegador (IndexedDB / LocalStorage) con herramienta integrada de exportación e importación de respaldos en formato JSON.
- **Biblioteca Bíblica**: Versión íntegra Reina-Valera 1960 (Antiguo Testamento y Nuevo Testamento, 66 libros y 1.189 capítulos) disponible sin requerir conexión continua.

---

## 1. Visión General y Concepto Principal

### ¿Qué hace la aplicación?
Permite al usuario leer cualquier libro y capítulo de la Biblia Reina-Valera 1960 con una experiencia tipográfica pulida y sin distracciones. Ofrece:
1. **Navegación Intuitiva**: Menú lateral retráctil que categoriza los libros por Testamento y grupos bíblicos (Pentateuco, Poéticos, Evangelios, Epístolas, etc.) con selección rápida de capítulo.
2. **Favoritos con Base Local**: Marcar versículos individuales o rangos al tocarlos, guardándolos con fecha y referencia en almacenamiento local.
3. **Historial de Lectura**: Registro automático de los últimos capítulos visitados para retomar la lectura al instante.
4. **Búsqueda Avanzada**: Búsqueda por palabras clave o frases exactas en todo el texto bíblico, con filtros por Antiguo o Nuevo Testamento y salto directo al versículo encontrado.
5. **Modos de Lectura**: Modo Claro, Modo Sepia (papel cálido para luz natural), Modo Oscuro (grafito) y Modo Noche OLED (negro puro para ahorro de batería y descanso en la oscuridad).

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujos Clave de Interacción
1. **Flujo de Lectura**: El usuario abre la app en el último capítulo leído (por defecto Génesis 1 o Juan 1). Puede avanzar o retroceder de capítulo con botones de navegación o atajos de teclado. Al hacer clic en un versículo, se despliega una barra de acción rápida para marcar como favorito o copiar al portapapeles.
2. **Flujo de Navegación Lateral (Drawer)**: Al pulsar el botón de menú o presionar un atajo, se desliza un panel lateral con buscador de libros y acceso inmediato a:
   - Selector de Libros y Capítulos (con filtro rápido por nombre).
   - Lista de Versículos Favoritos (con opción de filtrar y eliminar).
   - Historial de Lectura cronológico.
   - Respaldo de Datos (Exportar / Importar JSON).
3. **Flujo de Búsqueda Avanzada**: Acceso mediante botón o `Cmd/Ctrl + K`. Muestra resultados instantáneos con resaltado de la palabra clave, conteo de ocurrencias y posibilidad de limitar la búsqueda a Antiguo Testamento, Nuevo Testamento o el libro activo.
4. **Flujo de Ajustes de Lectura**: Selector flotante discreto en el encabezado para alternar tamaño de fuente (desde 14px hasta 28px), interlineado y tema de color.

### Identidad Visual y Paleta de Colores
- **Tipografía**: Sans-serif de alta legibilidad (`Plus Jakarta Sans`), con jerarquía estricta y números tabulares para capítulos y versículos.
- **Temas de Color**:
  - *Claro*: Fondo `#FFFFFF`, superficies `#F8FAFC`, texto `#0F172A`, acento `#2563EB`.
  - *Sepia / Papel*: Fondo `#FBF7EE`, superficies `#F3EDE0`, texto `#292524`, acento `#9A3412`.
  - *Oscuro*: Fondo `#0F172A`, superficies `#1E293B`, texto `#E2E8F0`, acento `#60A5FA`.
  - *Noche OLED*: Fondo `#000000`, superficies `#121212`, texto `#E4E4E7`, acento `#38BDF8`.
- **Disciplina de Interfaz (Anti-Slop)**: Sin píldoras decorativas innecesarias, sin animaciones lentas; microinteracciones bajo 150ms, ancho de lectura optimizado a ~68 caracteres por línea para no cansar la vista.

---

## 3. Decisiones de Producto y Arquitectura de Datos

- **Persistencia Local Segura**: Implementación de capa de almacenamiento en el cliente con sincronización a `localStorage` estructurado y soporte de descarga de copia de seguridad (`biblia_favoritos_backup.json`).
- **Indexación y Búsqueda Rápida**: Motor de búsqueda en memoria con normalización de acentos (para encontrar "fe", "oración" u "oracion" con la misma precisión) y cálculo de relevancia.
- **Dataset RVR60 Completo y Ligero**: Formato comprimido y optimizado de la Reina-Valera 1960 para carga inmediata sin pausas ni llamadas a APIs de terceros caídas.

---

## 4. Diagrama de Arquitectura del Sistema

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Barra Superior (Top Bar)                        │
│  [Menú Libros] ─── Santa Biblia RVR60 ─── [Buscar] [Ajustes A-] [Tema] │
└──────────────────┬─────────────────────────────────┬───────────────────┘
                   │                                 │
                   ▼                                 ▼
┌───────────────────────────────────┐  ┌─────────────────────────────────┐
│     Menú Desplegable Lateral      │  │        Lienzo de Lectura        │
│  ┌─────────────────────────────┐  │  │                                 │
│  │ Buscador de Libros (Filtro) │  │  │   Libro Actual · Capítulo N     │
│  ├─────────────────────────────┤  │  │   ───────────────────────────   │
│  │ Antiguo Testamento (39)     │  │  │   1. Versículo uno...           │
│  │ Nuevo Testamento (27)       │  │  │   2. Versículo dos [⭐ Favorito]│
│  ├─────────────────────────────┤  │  │   3. Versículo tres...          │
│  │ Favoritos Guardados (⭐)    │  │  │                                 │
│  │ Historial Reciente (🕒)     │  │  │   [◄ Anterior]   [Siguiente ►]  │
│  │ Respaldo (Exportar/Importar)│  │  │                                 │
│  └─────────────────────────────┘  │  └─────────────────────────────────┘
└───────────────────────────────────┘
                   │
                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  Base de Datos Local (Storage Engine)                  │
│   • favoritos: [{ id, libro, cap, versiculo, texto, fecha }]          │
│   • historial: [{ libro, cap, timestamp }]                            │
│   • preferencias: { tema, fontSize, lineHeight, libroActual, capActual}│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Plan de Ejecución por Fases

1. **Estructura y Dataset RVR60**: Creación de los datos completos de los 66 libros de la Reina-Valera 1960 organizados por testamentos, nombres estándar y capítulos con versículos íntegros.
2. **Servicio de Persistencia Local y Respaldo**: Módulo TypeScript para gestionar `favoritos`, `historial`, `preferencias`, exportación a archivo `.json` e importación con validación.
3. **Barra Superior y Menú Desplegable Lateral (Drawer)**:
   - Panel lateral con transiciones fluidas, buscador en vivo de libros y selector de capítulos numérico.
   - Pestañas para navegación por libros, versículos favoritos guardados e historial de lectura.
   - Modal/Panel de respaldo de datos.
4. **Visor de Lectura Minimalista**:
   - Renderizado limpio de capítulos con numeración clara.
   - Barra de acción contextual al hacer clic en un versículo (Marcar/Desmarcar Favorito, Copiar versículo con referencia).
   - Botones anterior/siguiente capítulo y atajos de flechas de teclado.
5. **Ajustes de Lectura y Modos Nocturnos**:
   - Controles de tamaño de tipografía (A-, A+) y temas (Claro, Sepia, Oscuro, Noche OLED).
6. **Búsqueda Avanzada**:
   - Modal de búsqueda instantánea con filtros por testamento, coincidencia de términos y salto directo al versículo seleccionado.
7. **Verificación y Compilación**:
   - Pruebas de compilación TypeScript (`compile_applet`), verificación de accesibilidad y soporte responsive en móvil y escritorio.
