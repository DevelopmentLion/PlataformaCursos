import { jsPDF } from 'jspdf';
import qrcode from 'qrcode-generator';
import { CertificateRecord, IssueCertificateInput } from '../types/certificate';
import {
  ApiError,
  apiRequest,
  buildQuery,
  isApiEnabled,
  readField,
  toId,
} from './apiClient';

export interface CertificateData {
  /** Nombre completo del alumno tal como aparecerá en la constancia */
  fullName: string;
  /** Título del curso completado */
  courseTitle: string;
  /** ID del curso (se usa para el folio de verificación) */
  courseId: string;
  /** Email del alumno (opcional, se imprime en el pie) */
  studentEmail?: string;
  /** Duración total del curso */
  duration?: string;
  /** Modalidad del curso, ej. "En línea" */
  modality?: string;
  /** Facilitador o instructor responsable */
  facilitator?: string;
  /** Temas / módulos que conforman el contenido temático */
  thematicContent?: string[];
  /** Inscripción que dio origen a la constancia */
  inscripcionId?: string;
  /** Usuario que completó el curso */
  usuarioId?: string;
  /** Folio existente; si se omite se genera uno nuevo */
  folio?: string;
  /**
   * URL base del verificador de constancias. Si se define, el QR apuntará
   * a `${verificationUrl}?folio=...`; si no, se usa la ruta pública
   * `/verificar-certificado` de la aplicación.
   */
  verificationUrl?: string;
}

/** Paleta formal de reconocimiento académico */
const NAVY: [number, number, number] = [21, 47, 78]; // #152F4E azul marino
const GOLD: [number, number, number] = [166, 124, 59]; // #A67C3B dorado antiguo
const CHARCOAL: [number, number, number] = [42, 42, 42]; // #2A2A2A carbón
const MUTED: [number, number, number] = [112, 112, 112]; // #707070 gris
const IVORY: [number, number, number] = [250, 248, 242]; // #FAF8F2 marfil

/** Normaliza espacios y genera un slug seguro para el nombre del archivo */
const slugify = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Fecha de expedición en formato largo es-MX, ej. "9 de noviembre de 2026" */
const formatLongDate = (date: Date): string => {
  const meses = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ];
  return `${date.getDate()} de ${meses[date.getMonth()]} de ${date.getFullYear()}`;
};

/** Folio único de la constancia, ej. EDU-2026-ML-K3F9A2 */
const buildFolio = (courseId: string): string => {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `EDU-${new Date().getFullYear()}-${courseId.toUpperCase()}-${random}`;
};

const CERTIFICATES_STORAGE_KEY = 'certificados';

const normalizeFolio = (value: string): string => value.trim().toUpperCase();

const nowIso = (): string => new Date().toISOString();

const generateCertificateId = (): string =>
  `cert-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * Constancias de demostración equivalentes a las inscripciones completadas
 * que ya incluye la plataforma. Permiten probar el verificador público sin
 * necesidad de generar un PDF previamente.
 */
const mockCertificates: CertificateRecord[] = [
  {
    id: 'cert-demo-1',
    folio: 'EDU-2026-1-ANA001',
    inscripcionId: 'insc-5',
    usuarioId: '5',
    nombreCompleto: 'Ana Martínez',
    cursoTitulo: 'Desarrollo Web Completo 2024: De Cero a Experto',
    cursoId: '1',
    duracion: '42h total',
    modalidad: 'En línea',
    facilitador: 'Juan Pérez',
    contenidoTematico: [
      'Introducción y fundamentos',
      'HTML y CSS',
      'JavaScript',
      'React',
    ],
    fechaEmision: '2026-02-20T18:30:00.000Z',
  },
  {
    id: 'cert-demo-2',
    folio: 'EDU-2026-4-PED001',
    inscripcionId: 'insc-3',
    usuarioId: '4',
    nombreCompleto: 'Pedro Sánchez',
    cursoTitulo: 'Diseño UI/UX con Figma - Curso Práctico',
    cursoId: '4',
    duracion: '18h total',
    modalidad: 'En línea',
    facilitador: 'Ana Martínez',
    contenidoTematico: [
      'Introducción a Figma',
      'Diseño de interfaces',
      'Prototipado',
    ],
    fechaEmision: '2026-02-20T18:30:00.000Z',
  },
];

const optionalId = (value: unknown): string | undefined =>
  value === undefined || value === null || value === '' ? undefined : toId(value);

/** Normaliza una respuesta del backend o un registro local al tipo CertificateRecord. */
export const normalizeCertificate = (raw: unknown): CertificateRecord => {
  const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const contenido =
    readField<unknown[]>(item, 'contenidoTematico') ??
    readField<unknown[]>(item, 'contenido_tematico');

  return {
    id: toId(readField(item, 'id')),
    folio: String(readField(item, 'folio', 'codigo') ?? ''),
    inscripcionId: optionalId(readField(item, 'inscripcionId', 'inscripcion_id')),
    usuarioId: optionalId(readField(item, 'usuarioId', 'usuario_id')),
    nombreCompleto: String(readField(item, 'nombreCompleto', 'nombre_completo') ?? ''),
    cursoTitulo: String(readField(item, 'cursoTitulo', 'curso_titulo') ?? ''),
    cursoId: toId(readField(item, 'cursoId', 'curso_id')),
    duracion: String(readField(item, 'duracion') ?? 'No especificada'),
    modalidad: String(readField(item, 'modalidad') ?? 'En línea'),
    facilitador: String(readField(item, 'facilitador') ?? 'Por asignar'),
    contenidoTematico: Array.isArray(contenido)
      ? contenido.map((tema) => String(tema))
      : [],
    fechaEmision: String(
      readField(item, 'fechaEmision', 'fecha_emision') ?? nowIso(),
    ),
    url: readField<string>(item, 'url') ?? undefined,
  };
};

const leerCertificados = (): CertificateRecord[] => {
  const stored = localStorage.getItem(CERTIFICATES_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed.map(normalizeCertificate);
    } catch {
      // Si el contenido local está corrupto, se continúa con los valores por defecto.
    }
  }

  // En modo API los datos reales vienen del backend; no se deben sembrar mocks.
  if (isApiEnabled()) return [];

  localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(mockCertificates));
  return mockCertificates.map((certificado) => ({ ...certificado }));
};

const guardarCertificados = (certificados: CertificateRecord[]): void => {
  localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(certificados));
};

const upsertCertificado = (certificado: CertificateRecord): void => {
  const certificados = leerCertificados();
  const index = certificados.findIndex((item) => item.id === certificado.id);
  if (index >= 0) {
    certificados[index] = certificado;
  } else {
    certificados.push(certificado);
  }
  guardarCertificados(certificados);
};

/**
 * Servicio de constancias.
 *
 * - Con `REACT_APP_API_URL` definido, la emisión se registra en D1 y la
 *   verificación pública consulta el backend sin necesidad de sesión.
 * - Sin API, se conserva el respaldo en localStorage con datos demo.
 */
export const certificateService = {
  getAll: (): CertificateRecord[] =>
    leerCertificados().sort(
      (a, b) => new Date(b.fechaEmision).getTime() - new Date(a.fechaEmision).getTime(),
    ),

  /** Reemplaza la caché local con las constancias del backend. */
  refreshFromApi: async (): Promise<CertificateRecord[]> => {
    if (!isApiEnabled()) return leerCertificados();

    const collected: CertificateRecord[] = [];
    const pageSize = 100;
    let offset = 0;

    for (let guard = 0; guard < 100; guard += 1) {
      const data = await apiRequest<unknown[]>(
        `/certificados${buildQuery({ limit: pageSize, offset })}`,
      );
      const page = Array.isArray(data) ? data.map(normalizeCertificate) : [];
      collected.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }

    guardarCertificados(collected);
    return collected;
  },

  findByFolio: async (folio: string): Promise<CertificateRecord | undefined> => {
    const normalized = normalizeFolio(folio);
    if (!normalized) return undefined;

    if (isApiEnabled()) {
      try {
        const found = await apiRequest<unknown>(
          `/certificados/verificar/${encodeURIComponent(normalized)}`,
        );
        const record = normalizeCertificate(found);
        upsertCertificado(record);
        return record;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return undefined;
        throw error;
      }
    }

    return leerCertificados().find(
      (certificado) => normalizeFolio(certificado.folio) === normalized,
    );
  },

  issue: async (input: IssueCertificateInput): Promise<CertificateRecord> => {
    if (isApiEnabled()) {
      const body: Record<string, unknown> = {
        nombreCompleto: input.nombreCompleto,
        cursoTitulo: input.cursoTitulo,
        cursoId: input.cursoId,
      };

      if (input.inscripcionId) body.inscripcionId = input.inscripcionId;
      if (input.usuarioId) body.usuarioId = input.usuarioId;
      if (input.folio) body.folio = normalizeFolio(input.folio);
      if (input.duracion) body.duracion = input.duracion;
      if (input.modalidad) body.modalidad = input.modalidad;
      if (input.facilitador) body.facilitador = input.facilitador;
      // Si va vacío, el backend toma las secciones reales del curso.
      if (input.contenidoTematico && input.contenidoTematico.length > 0) {
        body.contenidoTematico = input.contenidoTematico;
      }
      if (input.url) body.url = input.url;

      const created = await apiRequest<unknown>('/certificados', {
        method: 'POST',
        body,
      });
      const normalized = normalizeCertificate(created);
      upsertCertificado(normalized);
      return normalized;
    }

    const certificados = leerCertificados();
    const folioSolicitado = input.folio ? normalizeFolio(input.folio) : '';

    const existente = certificados.find(
      (certificado) =>
        (input.inscripcionId && certificado.inscripcionId === input.inscripcionId) ||
        (folioSolicitado && normalizeFolio(certificado.folio) === folioSolicitado),
    );

    const registro: CertificateRecord = {
      id: existente?.id || generateCertificateId(),
      folio: existente?.folio || folioSolicitado || buildFolio(input.cursoId),
      inscripcionId: input.inscripcionId ?? existente?.inscripcionId,
      usuarioId: input.usuarioId ?? existente?.usuarioId,
      nombreCompleto: input.nombreCompleto,
      cursoTitulo: input.cursoTitulo,
      cursoId: input.cursoId,
      duracion: input.duracion || existente?.duracion || 'No especificada',
      modalidad: input.modalidad || existente?.modalidad || 'En línea',
      facilitador: input.facilitador || existente?.facilitador || 'Por asignar',
      contenidoTematico:
        input.contenidoTematico && input.contenidoTematico.length > 0
          ? input.contenidoTematico
          : existente?.contenidoTematico || [],
      fechaEmision: existente?.fechaEmision || nowIso(),
      url: input.url ?? existente?.url,
    };

    const actualizados = existente
      ? certificados.map((certificado) =>
          certificado.id === existente.id ? registro : certificado,
        )
      : [...certificados, registro];

    guardarCertificados(actualizados);
    return registro;
  },

  resetToMockData: (): void => {
    guardarCertificados(mockCertificates);
  },
};

/** Convierte texto a bytes UTF-8 (soporta acentos y emojis). */
const toUtf8Bytes = (value: string): number[] => {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const code = value.codePointAt(i) as number;
    if (code > 0xffff) i += 1; // Par sustituto (emoji, etc.)
    if (code <= 0x7f) {
      bytes.push(code);
    } else if (code <= 0x7ff) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code <= 0xffff) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return bytes;
};

/** Genera una imagen GIF (data URL) con el código QR del contenido indicado */
const buildQrDataUrl = (payload: string): string => {
  const qr = qrcode(0, 'M');
  // La versión ESM no incluye stringToBytesFuncs; se asigna un codificador UTF-8.
  qrcode.stringToBytes = toUtf8Bytes;
  qr.addData(payload, 'Byte');
  qr.make();
  return qr.createDataURL(6, 2);
};

/**
 * Genera y descarga la constancia de terminación en PDF (A4 horizontal),
 * con estilo de diploma académico formal: marfil, azul marino y dorado.
 */
export const generateCertificatePdf = async ({
  fullName,
  courseTitle,
  courseId,
  studentEmail,
  duration,
  modality,
  facilitator,
  thematicContent,
  inscripcionId,
  usuarioId,
  folio: requestedFolio,
  verificationUrl,
}: CertificateData): Promise<CertificateRecord> => {
  const certificate = await certificateService.issue({
    folio: requestedFolio,
    inscripcionId,
    usuarioId,
    nombreCompleto: fullName,
    cursoTitulo: courseTitle,
    cursoId: courseId,
    duracion: duration,
    modalidad: modality,
    facilitador: facilitator,
    contenidoTematico: thematicContent,
  });

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210 mm
  const centerX = pageWidth / 2;

  // ------------------------------------------------------------------
  // Fondo marfil (papel de diploma)
  // ------------------------------------------------------------------
  doc.setFillColor(...IVORY);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // ------------------------------------------------------------------
  // Marco doble dorado
  // ------------------------------------------------------------------
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  doc.setLineWidth(0.35);
  doc.rect(13.5, 13.5, pageWidth - 27, pageHeight - 27);

  // Adornos de esquina (elles dobles)
  doc.setLineWidth(0.7);
  const arm = 9;
  const corners: Array<[number, number, number, number]> = [
    // [x, y, dirX, dirY]
    [18, 18, 1, 1],
    [pageWidth - 18, 18, -1, 1],
    [18, pageHeight - 18, 1, -1],
    [pageWidth - 18, pageHeight - 18, -1, -1],
  ];
  corners.forEach(([x, y, dx, dy]) => {
    doc.line(x, y, x + dx * arm, y);
    doc.line(x, y, x, y + dy * arm);
  });

  // ------------------------------------------------------------------
  // Texto espaciado (versalitas estilo diploma), centrado manual
  // ------------------------------------------------------------------
  const drawSpacedText = (
    text: string,
    y: number,
    spacing: number,
    color: [number, number, number] = NAVY,
    center = centerX,
  ) => {
    const chars = text.split('');
    const widths = chars.map((ch) => doc.getTextWidth(ch));
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let x = center - total / 2;
    doc.setTextColor(...color);
    chars.forEach((ch, i) => {
      doc.text(ch, x, y);
      x += widths[i] + spacing;
    });
  };

  // Rombito dorado (separador ornamental)
  const drawDiamond = (cx: number, cy: number, r: number) => {
    const points: Array<[number, number]> = [
      [cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy],
    ];
    const [first, ...rest] = points;
    doc.setFillColor(...GOLD);
    doc.lines(
      rest.map((p) => [p[0] - first[0], p[1] - first[1]]),
      first[0],
      first[1],
      [1, 1],
      'F',
      true,
    );
  };

  // Estrella de cinco puntas (sello)
  const drawStar = (cx: number, cy: number, R: number) => {
    const innerR = R * 0.4;
    const points: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 === 0 ? R : innerR;
      points.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
    }
    const [first, ...rest] = points;
    doc.setFillColor(...GOLD);
    doc.lines(
      rest.map((p) => [p[0] - first[0], p[1] - first[1]]),
      first[0],
      first[1],
      [1, 1],
      'F',
      true,
    );
  };

  // ------------------------------------------------------------------
  // Encabezado institucional
  // ------------------------------------------------------------------
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  drawSpacedText('EDUNOVA', 30, 3.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  drawSpacedText('PLATAFORMA DE APRENDIZAJE EN LÍNEA', 35.5, 1.4, MUTED);

  // Título principal
  doc.setFont('times', 'bold');
  doc.setFontSize(25);
  drawSpacedText('CONSTANCIA DE TERMINACIÓN', 52, 2);

  // Filacteria: línea — rombo — línea
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(centerX - 45, 58, centerX - 7, 58);
  doc.line(centerX + 7, 58, centerX + 45, 58);
  drawDiamond(centerX, 58, 1.7);

  // ------------------------------------------------------------------
  // Cuerpo
  // ------------------------------------------------------------------
  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(...MUTED);
  doc.text('Se otorga la presente constancia a:', centerX, 74, { align: 'center' });

  // Nombre del alumno (mayúsculas, con ajuste de línea)
  doc.setFont('times', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(...CHARCOAL);
  const nameLines = doc.splitTextToSize(fullName.toUpperCase(), pageWidth - 97) as string[];
  let y = 90;
  nameLines.forEach((line) => {
    doc.text(line, centerX, y, { align: 'center' });
    y += 10;
  });

  // Subrayado corto dorado bajo el nombre
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.35);
  doc.line(centerX - 15, y - 4, centerX + 15, y - 4);

  y += 6;
  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(...MUTED);
  doc.text('por haber completado satisfactoriamente el curso', centerX, y, { align: 'center' });

  // Título del curso en azul marino, con ajuste de línea
  y += 11;
  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...NAVY);
  const courseLines = doc.splitTextToSize(courseTitle, pageWidth - 97) as string[];
  courseLines.forEach((line) => {
    doc.text(line, centerX, y, { align: 'center' });
    y += 8;
  });

  // Datos académicos del curso (duración, modalidad y facilitador)
  const detailParts = [
    duration ? `Duración: ${duration}` : '',
    modality ? `Modalidad: ${modality}` : '',
    facilitator ? `Facilitador: ${facilitator}` : '',
  ].filter(Boolean);

  if (detailParts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    const detailLines = doc.splitTextToSize(
      detailParts.join('   ·   '),
      pageWidth - 110,
    ) as string[];
    detailLines.forEach((line) => {
      doc.text(line, centerX, y + 1, { align: 'center' });
      y += 5;
    });
  }

  // Fecha de expedición
  const dateY = Math.min(y + 4, 146);
  doc.setFont('times', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(...MUTED);
  doc.text(`Expedida el ${formatLongDate(new Date())}`, centerX, dateY, { align: 'center' });

  // ------------------------------------------------------------------
  // Sello dorado (izquierda)
  // ------------------------------------------------------------------
  const sealX = 66;
  const sealY = pageHeight - 52;
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.8);
  doc.circle(sealX, sealY, 15, 'S');
  doc.setLineWidth(0.3);
  doc.circle(sealX, sealY, 12.3, 'S');
  drawStar(sealX, sealY, 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  drawSpacedText('EDUNOVA', sealY + 20, 2.5, NAVY, sealX);

  // ------------------------------------------------------------------
  // Firma (derecha)
  // ------------------------------------------------------------------
  const signX = pageWidth - 78;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);
  doc.line(signX - 32, pageHeight - 55, signX + 32, pageHeight - 55);
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...CHARCOAL);
  doc.text('Dirección Académica', signX, pageHeight - 49, { align: 'center' });
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('EduNova', signX, pageHeight - 43, { align: 'center' });

  // ------------------------------------------------------------------
  // Pie: bloque de verificación con folio y código QR
  // ------------------------------------------------------------------
  const folioCode = certificate.folio;
  const baseVerificationUrl =
    verificationUrl ||
    process.env.REACT_APP_CERTIFICATE_VERIFICATION_URL ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}/verificar-certificado`
      : '');
  const qrPayload = baseVerificationUrl
    ? `${baseVerificationUrl}${baseVerificationUrl.includes('?') ? '&' : '?'}folio=${encodeURIComponent(folioCode)}`
    : `EduNova | Folio: ${folioCode} | Curso: ${courseTitle} | Alumno: ${fullName}`;
  const qrDataUrl = buildQrDataUrl(qrPayload);

  // Panel blanco con borde dorado para separar el folio y el QR del resto
  const panelWidth = 114;
  const panelHeight = 21;
  const panelX = centerX - panelWidth / 2;
  const panelY = pageHeight - 39; // 171 mm

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.3);
  doc.rect(panelX, panelY, panelWidth, panelHeight, 'FD');

  // Código QR (lado izquierdo del panel)
  const qrSize = 18;
  const qrX = panelX + 2;
  const qrY = panelY + (panelHeight - qrSize) / 2;
  doc.addImage(qrDataUrl, 'GIF', qrX, qrY, qrSize, qrSize);

  // Separador vertical
  const dividerX = qrX + qrSize + 3;
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.2);
  doc.line(dividerX, panelY + 3, dividerX, panelY + panelHeight - 3);

  // Datos del folio (lado derecho del panel)
  const textX = dividerX + 4;
  const textMaxWidth = panelX + panelWidth - 3 - textX;

  /** Ajusta el tamaño de fuente para que el texto quepa en el ancho indicado */
  const fitFontSize = (text: string, maxWidth: number, start: number, min: number): number => {
    let size = start;
    doc.setFontSize(size);
    while (size > min && doc.getTextWidth(text) > maxWidth) {
      size -= 0.25;
      doc.setFontSize(size);
    }
    return size;
  };

  /** Recorta el texto con elipsis si excede el ancho disponible */
  const truncateToWidth = (text: string, maxWidth: number): string => {
    if (doc.getTextWidth(text) <= maxWidth) return text;
    let truncated = text;
    while (truncated.length > 1 && doc.getTextWidth(`${truncated}…`) > maxWidth) {
      truncated = truncated.slice(0, -1);
    }
    return `${truncated}…`;
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  doc.text('FOLIO DE VERIFICACIÓN', textX, panelY + 6.5);

  doc.setFont('helvetica', 'bold');
  fitFontSize(folioCode, textMaxWidth, 10, 7);
  doc.setTextColor(...NAVY);
  doc.text(folioCode, textX, panelY + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  const caption = studentEmail
    ? `Expedida a: ${studentEmail}`
    : 'Escanea el código QR para verificar';
  doc.text(truncateToWidth(caption, textMaxWidth), textX, panelY + 17.5);

  // ------------------------------------------------------------------
  // Descarga
  // ------------------------------------------------------------------
  const fileName = `constancia-${slugify(fullName)}.pdf`;
  doc.save(fileName);

  return certificate;
};
