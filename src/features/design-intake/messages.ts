export const DESIGN_INTAKE_MESSAGES = {
  title: 'Diseño a historias',
  subtitle:
    'Sube mockups o capturas de interfaz para analizar pantallas y generar borradores trazables de historias de usuario.',
  uploadButton: 'Subir diseño',
  uploadAndAnalyze: 'Subir y analizar',
  analyzeButton: 'Analizar diseño',
  cancel: 'Cancelar',
  sensitiveCheckLabel:
    'Confirmo que las imágenes no contienen datos personales ni credenciales reales.',
  sensitiveCheckRequired: 'Debe confirmar que las imágenes no contienen datos sensibles.',
  unsupportedFormat: 'El archivo no tiene un formato admitido.',
  fileTooLarge: 'El archivo supera el tamaño máximo permitido.',
  tooManyImages: 'Puede subir hasta 8 imágenes por análisis.',
  minImagesRequired: 'Debe subir al menos una imagen de interfaz.',
  titleTooLong: 'El título no puede superar los 100 caracteres.',
  uploadSuccess: 'Diseño cargado correctamente.',
  analysisReady: 'Análisis listo. Revise las pantallas detectadas.',
  validateAnalysis: 'Validar análisis',
  rejectAnalysis: 'Rechazar análisis',
  generateStories: 'Generar historias',
  accessibilityBadge: 'Observación del análisis',
  confirmDraft: 'Confirmar',
  discardDraft: 'Descartar',
  saveChanges: 'Guardar cambios',
  createNewVersion: 'Crear nueva versión',
  importConfirmed: 'Importar confirmados',
  exportMarkdown: 'Exportar Markdown',
  importAnyway: 'Importar de todos modos',
  placementSectionTitle: 'Ubicación',
  noSprintLabel: 'Backlog sin sprint',
  createNewEpicLabel: 'Crear épica nueva',
  technicalFailure: 'No fue posible completar la operación. Intente nuevamente.',
  loadFailure: 'No fue posible cargar la información. Intente nuevamente.',
  onlyAdminManagerImport: 'Solo un Administrador o Gerente puede importar historias al backlog.',
  onlyAdminManagerValidate: 'Solo un Administrador o Gerente puede validar el análisis.',
} as const;

export const FIBONACCI_OPTIONS = [1, 2, 3, 5, 8, 13] as const;

export const MOSCOW_OPTIONS = ['Must have', 'Should have', 'Could have', "Won't have"] as const;

export const TASK_TYPE_OPTIONS = ['Frontend', 'Backend', 'BD', 'QA'] as const;
