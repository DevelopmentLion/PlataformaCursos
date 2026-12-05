import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  CalendarMonth,
  CheckCircle,
  Computer,
  MenuBook,
  Person,
  Print,
  Schedule,
  Search,
  Tag,
  VerifiedUser,
} from '@mui/icons-material';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { certificateService } from '../services/certificateService';
import { CertificateRecord } from '../types/certificate';

interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const InfoItem: React.FC<InfoItemProps> = ({ icon, label, value }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: 1.5,
      p: 2,
      borderRadius: 2,
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
      border: '1px solid #2A2A2A',
    }}
  >
    <Box sx={{ color: '#00FF00', display: 'flex', mt: 0.25 }}>{icon}</Box>
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        {label}
      </Typography>
      <Typography variant="body1" sx={{ fontWeight: 600, color: '#FFFFFF', wordBreak: 'break-word' }}>
        {value}
      </Typography>
    </Box>
  </Box>
);

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Verificador público de constancias.
 *
 * Esta ruta no está protegida por RoleRoute: cualquier persona con el folio
 * puede consultar la información registrada, sin iniciar sesión ni registrarse.
 */
const VerifyCertificate: React.FC = () => {
  const { folio: folioParam } = useParams<{ folio?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const folioFromUrl = (folioParam || searchParams.get('folio') || '').trim();

  const [folioInput, setFolioInput] = useState('');
  const [searchedFolio, setSearchedFolio] = useState('');
  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!folioFromUrl) {
      setFolioInput('');
      setSearchedFolio('');
      setCertificate(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const found = (await certificateService.findByFolio(folioFromUrl)) || null;
        if (cancelled) return;
        setFolioInput(folioFromUrl);
        setSearchedFolio(folioFromUrl);
        setCertificate(found);
        setNotFound(!found);
      } catch {
        if (cancelled) return;
        setFolioInput(folioFromUrl);
        setSearchedFolio(folioFromUrl);
        setCertificate(null);
        setNotFound(true);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [folioFromUrl]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const folio = folioInput.trim();
    if (!folio) return;

    if (folioParam) {
      navigate(`/verificar-certificado?folio=${encodeURIComponent(folio)}`);
    } else {
      setSearchParams({ folio });
    }
  };

  const handleReset = () => {
    setFolioInput('');
    setSearchedFolio('');
    setCertificate(null);
    setNotFound(false);
    navigate('/verificar-certificado');
  };

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - 64px)',
        py: { xs: 5, md: 8 },
        background:
          'radial-gradient(circle at 50% 0%, rgba(0, 255, 0, 0.12), transparent 45%), #0D0D0D',
      }}
    >
      <Container maxWidth="md">
        {/* Encabezado */}
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Box
            sx={{
              width: 76,
              height: 76,
              mx: 'auto',
              mb: 2,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              backgroundColor: 'rgba(0, 255, 0, 0.12)',
              border: '2px solid #00FF00',
              color: '#00FF00',
            }}
          >
            <VerifiedUser sx={{ fontSize: 42 }} />
          </Box>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#FFFFFF', mb: 1 }}>
            Verificación de constancias
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 620, mx: 'auto' }}>
            Consulta la autenticidad de una constancia emitida por EDUNOVA.
            Ingresa el folio que aparece en el pie del documento o escanea su código QR.
          </Typography>
          <Chip
            icon={<CheckCircle />}
            label="Consulta pública · Sin inicio de sesión ni registro"
            color="success"
            variant="outlined"
            sx={{ mt: 2, fontWeight: 600 }}
          />
        </Box>

        {/* Buscador */}
        <Paper
          component="form"
          onSubmit={handleSubmit}
          elevation={0}
          sx={{
            p: { xs: 3, md: 4 },
            backgroundColor: '#1A1A1A',
            border: '1px solid #333',
            borderRadius: 3,
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              label="Folio de la constancia"
              placeholder="Ej. EDU-2026-1-ANA001"
              value={folioInput}
              onChange={(event) => setFolioInput(event.target.value)}
              autoFocus
              slotProps={{
                input: {
                  startAdornment: <Tag sx={{ color: '#00FF00', mr: 1 }} />,
                },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              startIcon={<Search />}
              disabled={!folioInput.trim()}
              sx={{ px: 4, minWidth: { sm: 170 }, fontWeight: 700 }}
            >
              Verificar
            </Button>
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
            El folio no distingue mayúsculas de minúsculas. Ejemplo de prueba:
            {' '}
            <Box component="span" sx={{ color: '#00FF00', fontWeight: 700 }}>
              EDU-2026-1-ANA001
            </Box>
          </Typography>
        </Paper>

        {/* Sin resultados */}
        {notFound && searchedFolio && (
          <Alert severity="error" sx={{ mt: 3 }}>
            No encontramos una constancia registrada con el folio{' '}
            <strong>{searchedFolio.toUpperCase()}</strong>. Revisa que esté escrito
            correctamente o comunícate con la institución.
          </Alert>
        )}

        {/* Resultado válido */}
        {certificate && (
          <Paper
            elevation={0}
            sx={{
              mt: 4,
              p: { xs: 3, md: 5 },
              borderRadius: 3,
              backgroundColor: '#1A1A1A',
              border: '1px solid rgba(0, 255, 0, 0.45)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                inset: '0 0 auto 0',
                height: 4,
                background: 'linear-gradient(90deg, #00FF00, #00E5FF)',
              }}
            />

            <Box
              sx={{
                display: 'flex',
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                gap: 2,
                flexDirection: { xs: 'column', sm: 'row' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <CheckCircle sx={{ color: '#00FF00', fontSize: 42 }} />
                <Box>
                  <Typography variant="overline" sx={{ color: '#00FF00', fontWeight: 700 }}>
                    Constancia verificada
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#FFFFFF' }}>
                    {certificate.nombreCompleto}
                  </Typography>
                </Box>
              </Box>
              <Chip label="Documento válido" color="success" sx={{ fontWeight: 700 }} />
            </Box>

            <Divider sx={{ my: 3, borderColor: '#333' }} />

            <Typography variant="overline" sx={{ color: '#B0B0B0', display: 'block' }}>
              Curso
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#FFFFFF', mb: 3 }}>
              {certificate.cursoTitulo}
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                gap: 2,
              }}
            >
              <InfoItem icon={<Tag />} label="Folio" value={certificate.folio} />
              <InfoItem icon={<Schedule />} label="Duración" value={certificate.duracion} />
              <InfoItem icon={<Computer />} label="Modalidad" value={certificate.modalidad} />
              <InfoItem icon={<Person />} label="Facilitador" value={certificate.facilitador} />
              <InfoItem
                icon={<CalendarMonth />}
                label="Fecha de emisión"
                value={formatDate(certificate.fechaEmision)}
              />
            </Box>

            <Box sx={{ mt: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <MenuBook sx={{ color: '#00E5FF' }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#FFFFFF' }}>
                  Contenido temático
                </Typography>
              </Box>
              {certificate.contenidoTematico.length > 0 ? (
                <List dense disablePadding>
                  {certificate.contenidoTematico.map((tema, index) => (
                    <ListItem key={`${tema}-${index}`} sx={{ px: 0, py: 0.5 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <CheckCircle sx={{ color: '#00FF00', fontSize: 18 }} />
                      </ListItemIcon>
                      <ListItemText
                        primary={tema}
                        slotProps={{ primary: { sx: { color: '#E0E0E0' } } }}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  El contenido temático no está disponible para esta constancia.
                </Typography>
              )}
            </Box>

            <Box
              sx={{
                mt: 4,
                p: 3,
                borderRadius: 2,
                backgroundColor: 'rgba(0, 255, 0, 0.06)',
                border: '1px solid rgba(0, 255, 0, 0.25)',
                textAlign: 'center',
              }}
            >
              <Typography variant="body2" sx={{ color: '#FFFFFF', mb: 1 }}>
                Constancia emitida por <strong>EDUNOVA</strong> Plataforma de aprendizaje Online.
              </Typography>
              <Typography variant="body2" sx={{ color: '#B0B0B0' }}>
                Documento verificado y registrado en la base de datos institucional
              </Typography>
            </Box>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ mt: 3, justifyContent: 'flex-end' }}
            >
              <Button
                variant="outlined"
                startIcon={<Print />}
                onClick={() => window.print()}
                sx={{ borderColor: '#00E5FF', color: '#00E5FF' }}
              >
                Imprimir
              </Button>
              <Button variant="outlined" startIcon={<Search />} onClick={handleReset}>
                Verificar otro folio
              </Button>
            </Stack>
          </Paper>
        )}
      </Container>
    </Box>
  );
};

export default VerifyCertificate;
