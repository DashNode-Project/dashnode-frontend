export const MARKETING_MESSAGES = {
  title: 'Asesor de marketing',
  subtitle:
    'Analiza imágenes o videos propios, integra funcionalidades terminadas y genera propuestas de campaña bilingües con revisión de cumplimiento.',
  newQueryButton: 'Nueva consulta',
  historyTitle: 'Consultas del proyecto',
  historyEmpty: 'Aún no hay consultas de marketing en este proyecto.',
  loadFailure: 'No fue posible cargar las consultas de marketing.',
  unverifiedBanner:
    'Sugerencia generada por IA — no verificada. Revise los hallazgos de cumplimiento y las fuentes antes de usar o publicar.',
  sensitiveCheckLabel:
    'Confirmo que el material no contiene datos personales ni confidenciales sin autorización.',
  sensitiveCheckRequired:
    'Debe confirmar que el material no contiene datos personales ni confidenciales.',
  briefPlaceholder:
    'Describe el objetivo de la campaña, el producto o funcionalidad a destacar y el tono esperado (20 a 2000 caracteres)…',
  briefLengthError: 'El brief debe tener entre 20 y 2000 caracteres.',
  filesCountError: 'Debe adjuntar entre 1 y 3 archivos (imagen PNG/JPG/WEBP o video MP4/WEBM).',
  fileFormatError: 'Formato no admitido. Use PNG, JPG, WEBP, MP4 o WEBM.',
  imageSizeError: 'Cada imagen debe pesar máximo 5 MB.',
  videoSizeError: 'Cada video debe pesar máximo 25 MB.',
  totalSizeError: 'El tamaño total de los adjuntos supera el límite de 50 MB.',
  complianceAckCheckbox:
    'He revisado los hallazgos de cumplimiento, las hipótesis señaladas y las fuentes antes de copiar o descargar esta sugerencia.',
  complianceAckRequiredHint:
    'Registre su reconocimiento de cumplimiento para habilitar la copia y descarga en Markdown.',
  markdownCopied: 'Sugerencia copiada en formato Markdown.',
  markdownDownloaded: 'Archivo Markdown descargado.',
  deleteModalTitle: 'Eliminar consulta de marketing',
  deleteModalBody:
    'Esta acción eliminará la consulta, el snapshot de contexto, la sugerencia y los adjuntos privados del proyecto. Quedará un registro de auditoría sin contenido.',
  storyDeepLinkBanner:
    'Llegaste desde una funcionalidad terminada. Crea una consulta en modo "Con contexto del proyecto" para preseleccionarla.',
} as const;

export const MARKETING_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Borrador',
  CONTEXT_CONFIRMED: 'Contexto confirmado',
  ANALYZED: 'Adjuntos analizados',
  SUGGESTED: 'Sugerencia lista',
  FAILED: 'Error',
};
