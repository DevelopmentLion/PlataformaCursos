import React from 'react';
import { Alert, Box, Button, Chip, Typography } from '@mui/material';
import {
  AttachFile,
  Description,
  Download,
  Image as ImageIcon,
  LockOutlined,
  OpenInNew,
  PictureAsPdf,
  VideoLibrary,
} from '@mui/icons-material';
import { ContenidoLeccion } from '../types/cursoContenido';
import { ContentType } from '../types/content';

interface LessonContentProps {
  contenido: ContenidoLeccion[];
  /** Mensaje mostrado cuando la lección no tiene contenido. */
  emptyMessage?: string;
}

const TYPE_META: Record<
  ContentType,
  { label: string; color: string; icon: React.ReactNode }
> = {
  video: { label: 'Video', color: '#f59e0b', icon: <VideoLibrary fontSize="small" /> },
  pdf: { label: 'PDF', color: '#ef4444', icon: <PictureAsPdf fontSize="small" /> },
  text: { label: 'Texto libre', color: '#3b82f6', icon: <Description fontSize="small" /> },
  image: { label: 'Imagen', color: '#10b981', icon: <ImageIcon fontSize="small" /> },
  file: { label: 'Archivo', color: '#64748b', icon: <AttachFile fontSize="small" /> },
};

const esUrlUtil = (url?: string): boolean => {
  const value = (url || '').trim();
  return value.length > 0 && value !== '#';
};

/** Convierte enlaces de YouTube/Vimeo en URLs embebibles. */
const getVideoEmbedUrl = (rawUrl?: string): string | null => {
  if (!esUrlUtil(rawUrl)) return null;

  let url: URL;
  try {
    url = new URL(rawUrl as string, window.location.origin);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    if (url.pathname.startsWith('/embed/')) return rawUrl as string;
    const id =
      url.searchParams.get('v') ||
      url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)?.[1];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
    const id = url.pathname
      .split('/')
      .filter(Boolean)
      .find((part) => /^\d+$/.test(part));
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  return null;
};

const RecursoHeader: React.FC<{ item: ContenidoLeccion }> = ({ item }) => {
  const meta = TYPE_META[item.tipo] ?? TYPE_META.file;
  const soloConsulta =
    item.descargable === false && (item.tipo === 'pdf' || item.tipo === 'file');

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.5 }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 1,
          backgroundColor: meta.color,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {meta.icon}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          {item.titulo || 'Recurso'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
          <Chip size="small" label={meta.label} />
          {soloConsulta && (
            <Chip
              size="small"
              color="warning"
              variant="outlined"
              icon={<LockOutlined />}
              label="Solo consulta"
            />
          )}
          {item.duracion && <Chip size="small" variant="outlined" label={item.duracion} />}
          {item.tamanoArchivo && (
            <Chip size="small" variant="outlined" label={item.tamanoArchivo} />
          )}
        </Box>
      </Box>
    </Box>
  );
};

const RecursoViewer: React.FC<{ item: ContenidoLeccion }> = ({ item }) => {
  if (item.tipo === 'text') {
    if (!item.contenido?.trim()) {
      return <Alert severity="warning">Este contenido de texto está vacío.</Alert>;
    }
    return (
      <Typography
        variant="body2"
        sx={{ whiteSpace: 'pre-wrap', color: 'text.secondary' }}
      >
        {item.contenido}
      </Typography>
    );
  }

  if (!esUrlUtil(item.url)) {
    return (
      <Alert severity="warning">
        Este recurso no tiene una URL configurada. Pide a tu instructor que lo
        vuelva a cargar.
      </Alert>
    );
  }

  const url = item.url as string;

  if (item.tipo === 'video') {
    const embedUrl = getVideoEmbedUrl(url);
    if (embedUrl) {
      return (
        <Box
          component="iframe"
          src={embedUrl}
          title={item.titulo || 'Video de la lección'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          sx={{
            width: '100%',
            aspectRatio: '16 / 9',
            border: 0,
            borderRadius: 1,
            backgroundColor: '#000',
          }}
        />
      );
    }

    return (
      <Box
        component="video"
        src={url}
        controls
        preload="metadata"
        sx={{ width: '100%', maxHeight: 420, borderRadius: 1, backgroundColor: '#000' }}
      />
    );
  }

  if (item.tipo === 'image') {
    return (
      <Box
        component="img"
        src={url}
        alt={item.titulo || 'Imagen de la lección'}
        sx={{
          display: 'block',
          maxWidth: '100%',
          maxHeight: 420,
          borderRadius: 1,
          objectFit: 'contain',
        }}
      />
    );
  }

  if (item.tipo === 'pdf') {
    const puedeDescargar = item.descargable !== false;
    // El parámetro toolbar=0 oculta la barra del visor PDF de Chromium; es una
    // medida disuasoria, no impide la descarga a un usuario avanzado.
    // El parámetro v evita que el navegador reutilice una respuesta cacheada
    // de antes de permitir incrustar los archivos (X-Frame-Options).
    const [baseUrl] = url.split('#');
    const separador = baseUrl.includes('?') ? '&' : '?';
    const pdfUrl = `${baseUrl}${separador}v=2`;
    const pdfSrc = puedeDescargar
      ? `${pdfUrl}#view=FitH`
      : `${pdfUrl}#toolbar=0&navpanes=0&view=FitH`;

    return (
      <Box>
        <Box
          component="iframe"
          src={pdfSrc}
          title={item.titulo || 'Documento PDF'}
          sx={{
            width: '100%',
            height: { xs: 420, sm: 640 },
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 1,
            backgroundColor: '#fff',
          }}
        />

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mt: 1.5,
            flexWrap: 'wrap',
          }}
        >
          {puedeDescargar ? (
            <>
              <Button
                size="small"
                variant="contained"
                startIcon={<Download />}
                href={url}
                download
                target="_blank"
                rel="noopener noreferrer"
              >
                Descargar PDF
              </Button>
              <Button
                size="small"
                variant="text"
                startIcon={<OpenInNew />}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir en pestaña nueva
              </Button>
            </>
          ) : (
            <Alert severity="info" icon={<LockOutlined />} sx={{ py: 0.25 }}>
              Este documento es <strong>solo para consulta</strong> y no está
              disponible para descarga.
            </Alert>
          )}
        </Box>
      </Box>
    );
  }

  if (item.tipo === 'file') {
    const puedeDescargar = item.descargable !== false;

    if (!puedeDescargar) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Alert severity="info" icon={<LockOutlined />} sx={{ py: 0.25 }}>
            Este archivo es <strong>solo para consulta</strong>. Puedes abrirlo en
            una pestaña nueva, pero no está pensado para descargarse.
          </Alert>
          <Box>
            <Button
              size="small"
              variant="outlined"
              startIcon={<OpenInNew />}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver archivo
            </Button>
          </Box>
        </Box>
      );
    }

    return (
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button
          size="small"
          variant="contained"
          startIcon={<Download />}
          href={url}
          download
          target="_blank"
          rel="noopener noreferrer"
        >
          Descargar archivo
        </Button>
        <Button
          size="small"
          variant="text"
          startIcon={<OpenInNew />}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir en pestaña nueva
        </Button>
      </Box>
    );
  }

  return (
    <Button
      size="small"
      variant="outlined"
      endIcon={<OpenInNew />}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      Abrir archivo
    </Button>
  );
};

/**
 * Renderiza los recursos de una lección tal como los consume el alumno.
 * Se reutiliza en el panel del estudiante, el detalle del curso y la vista
 * previa del instructor.
 */
const LessonContent: React.FC<LessonContentProps> = ({
  contenido,
  emptyMessage = 'Esta lección todavía no tiene recursos.',
}) => {
  if (!contenido || contenido.length === 0) {
    return <Alert severity="info">{emptyMessage}</Alert>;
  }

  const ordenados = [...contenido].sort((a, b) => a.orden - b.orden);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {ordenados.map((item) => (
        <Box
          key={item.id}
          sx={{
            p: 2,
            borderRadius: 2,
            border: '1px solid rgba(255,255,255,0.12)',
            backgroundColor: 'rgba(255,255,255,0.03)',
          }}
        >
          <RecursoHeader item={item} />
          <RecursoViewer item={item} />
        </Box>
      ))}
    </Box>
  );
};

export default LessonContent;
