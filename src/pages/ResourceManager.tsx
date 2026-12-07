import React, { useCallback, useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tabs,
  Tab,
  Card,
  CardContent,
  InputLabel,
  FormControl,
  Select,
  MenuItem,
  LinearProgress,
} from '@mui/material';
import {
  Delete,
  Upload,
  VideoLibrary,
  PictureAsPdf,
  Image,
  AttachFile,
  ArrowBack,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { resourceService } from '../services/resourceService';
import { Resource, ResourceType } from '../types/resource';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/authRoutes';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const ResourceManager: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);

  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [selectedType, setSelectedType] = useState<ResourceType>('video');
  const [pidiendoArchivo, setPendingFile] = useState<File | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loadError, setLoadError] = useState('');

  const cargarRecursos = useCallback(async () => {
    try {
      const todos = await resourceService.getAllResources();
      setResources(todos);
      setLoadError('');
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'No se pudieron cargar los recursos.',
      );
    }
  }, []);

  useEffect(() => {
    cargarRecursos();
  }, [cargarRecursos]);

  const courseResources = id
    ? resources.filter((resource) => resource.courseId === id)
    : resources;
  const videoResources = courseResources.filter((resource) => resource.type === 'video');
  const pdfResources = courseResources.filter((resource) => resource.type === 'pdf');
  const imageResources = courseResources.filter((resource) => resource.type === 'image');
  const fileResources = courseResources.filter((resource) => resource.type === 'file');

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      setLoadError('El archivo no debe superar los 25 MB.');
      setPendingFile(null);
      return;
    }

    setLoadError('');
    setPendingFile(file);
  };

  const handleUpload = async () => {
    if (!pidiendoArchivo) {
      setLoadError('Selecciona un archivo antes de subirlo.');
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => (prev >= 90 ? 90 : prev + 10));
    }, 250);

    try {
      await resourceService.uploadFile(
        pidiendoArchivo,
        selectedType,
        id,
        user?.id,
      );
      await cargarRecursos();
      setUploadProgress(100);
      setPendingFile(null);
      setTimeout(() => {
        setUploading(false);
        setUploadDialog(false);
        setUploadProgress(0);
      }, 400);
    } catch (error) {
      setUploading(false);
      setUploadProgress(0);
      setLoadError(
        error instanceof Error ? error.message : 'No se pudo subir el archivo.',
      );
    } finally {
      clearInterval(progressInterval);
    }
  };

  const closeUploadDialog = () => {
    if (uploading) return;
    setUploadDialog(false);
    setPendingFile(null);
    setUploadProgress(0);
  };

  const openUploadDialog = () => {
    setPendingFile(null);
    setUploadProgress(0);
    setLoadError('');
    setUploadDialog(true);
  };

  const handleDeleteResource = async (resourceId: string) => {
    await resourceService.deleteResource(resourceId);
    await cargarRecursos();
  };

  const getResourceIcon = (type: ResourceType) => {
    switch (type) {
      case 'video':
        return <VideoLibrary />;
      case 'pdf':
        return <PictureAsPdf />;
      case 'image':
        return <Image />;
      case 'file':
        return <AttachFile />;
      default:
        return <AttachFile />;
    }
  };

  const getResourceColor = (type: ResourceType) => {
    switch (type) {
      case 'video':
        return '#f59e0b';
      case 'pdf':
        return '#ef4444';
      case 'image':
        return '#10b981';
      case 'file':
        return '#64748b';
      default:
        return '#64748b';
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() =>
          id
            ? navigate(`/admin/courses/${id}/content`)
            : navigate(getDashboardPath(user?.role))
        }
        sx={{ mb: 3 }}
      >
        {id ? 'Volver a Contenido' : 'Volver al Panel'}
      </Button>

      {loadError && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setLoadError('')}>
          {loadError}
        </Alert>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Gestión de Recursos
        </Typography>
        <Button
          variant="contained"
          startIcon={<Upload />}
          onClick={openUploadDialog}
          sx={{ py: 1.5, px: 3 }}
        >
          Subir Recurso
        </Button>
      </Box>

      <Paper elevation={2}>
        <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
          <Tab label="Todos" />
          <Tab label="Videos" />
          <Tab label="PDFs" />
          <Tab label="Imágenes" />
          <Tab label="Archivos" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          {courseResources.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Upload sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
              <Typography variant="h6" sx={{ mb: 2 }}>
                No hay recursos subidos
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Sube videos, PDFs, imágenes y otros recursos para usar en tus cursos
              </Typography>
              <Button
                variant="contained"
                startIcon={<Upload />}
                onClick={openUploadDialog}
              >
                Subir Primer Recurso
              </Button>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Tipo</TableCell>
                    <TableCell>Título</TableCell>
                    <TableCell>Archivo</TableCell>
                    <TableCell>Tamaño</TableCell>
                    <TableCell>Fecha</TableCell>
                    <TableCell align="center">Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {courseResources.map((resource) => (
                    <TableRow key={resource.id} hover>
                      <TableCell>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            width: 40,
                            height: 40,
                            borderRadius: 1,
                            backgroundColor: getResourceColor(resource.type),
                            color: 'white',
                          }}
                        >
                          {getResourceIcon(resource.type)}
                        </Box>
                      </TableCell>
                      <TableCell>{resource.title}</TableCell>
                      <TableCell sx={{ maxWidth: 200 }}>
                        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {resource.fileName}
                        </Typography>
                      </TableCell>
                      <TableCell>{resource.fileSize}</TableCell>
                      <TableCell>
                        {new Date(resource.uploadedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" onClick={() => handleDeleteResource(resource.id)} color="error">
                          <Delete fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {videoResources.length === 0 ? (
            <Alert severity="info">No hay videos subidos</Alert>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              {videoResources.map((resource) => (
                <Card key={resource.id}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <VideoLibrary sx={{ fontSize: 40, color: '#f59e0b' }} />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 500 }}>
                          {resource.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {resource.fileName}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">
                        {resource.fileSize}
                      </Typography>
                      <IconButton size="small" onClick={() => handleDeleteResource(resource.id)} color="error">
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          {pdfResources.length === 0 ? (
            <Alert severity="info">No hay PDFs subidos</Alert>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              {pdfResources.map((resource) => (
                <Card key={resource.id}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <PictureAsPdf sx={{ fontSize: 40, color: '#ef4444' }} />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 500 }}>
                          {resource.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {resource.fileName}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">
                        {resource.fileSize}
                      </Typography>
                      <IconButton size="small" onClick={() => handleDeleteResource(resource.id)} color="error">
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          {imageResources.length === 0 ? (
            <Alert severity="info">No hay imágenes subidas</Alert>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              {imageResources.map((resource) => (
                <Card key={resource.id}>
                  <CardContent>
                    <Box
                      component="img"
                      src={resource.url}
                      alt={resource.title}
                      sx={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 1, mb: 2 }}
                    />
                    <Typography variant="h6" sx={{ fontWeight: 500 }}>
                      {resource.title}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">
                        {resource.fileSize}
                      </Typography>
                      <IconButton size="small" onClick={() => handleDeleteResource(resource.id)} color="error">
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          {fileResources.length === 0 ? (
            <Alert severity="info">No hay archivos subidos</Alert>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Tipo</TableCell>
                    <TableCell>Título</TableCell>
                    <TableCell>Archivo</TableCell>
                    <TableCell>Tamaño</TableCell>
                    <TableCell align="center">Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {fileResources.map((resource) => (
                    <TableRow key={resource.id} hover>
                      <TableCell>
                        <AttachFile sx={{ color: '#64748b' }} />
                      </TableCell>
                      <TableCell>{resource.title}</TableCell>
                      <TableCell>{resource.fileName}</TableCell>
                      <TableCell>{resource.fileSize}</TableCell>
                      <TableCell align="center">
                        <IconButton size="small" onClick={() => handleDeleteResource(resource.id)} color="error">
                          <Delete fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>
      </Paper>

      {/* Dialog para subir recurso */}
      <Dialog open={uploadDialog} onClose={closeUploadDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Subir Nuevo Recurso</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Tipo de Recurso</InputLabel>
              <Select
                value={selectedType}
                label="Tipo de Recurso"
                onChange={(e) => setSelectedType(e.target.value as ResourceType)}
              >
                <MenuItem value="video">🎥 Video</MenuItem>
                <MenuItem value="pdf">📄 PDF</MenuItem>
                <MenuItem value="image">🖼️ Imagen</MenuItem>
                <MenuItem value="file">📎 Archivo</MenuItem>
              </Select>
            </FormControl>

            <Box
              sx={{
                border: '2px dashed #cbd5e1',
                borderRadius: 2,
                p: 4,
                textAlign: 'center',
                cursor: 'pointer',
                '&:hover': { borderColor: '#1e3a8a' },
              }}
            >
              <input
                type="file"
                accept={
                  selectedType === 'video'
                    ? 'video/*'
                    : selectedType === 'pdf'
                    ? 'application/pdf'
                    : selectedType === 'image'
                    ? 'image/*'
                    : '*'
                }
                onChange={handleFileSelect}
                style={{ display: 'none' }}
                id="file-upload"
              />
              <label htmlFor="file-upload">
                <Upload sx={{ fontSize: 48, color: '#cbd5e1', mb: 2 }} />
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {uploading
                    ? 'Subiendo...'
                    : pidiendoArchivo
                    ? pidiendoArchivo.name
                    : 'Arrastra un archivo aquí o haz clic para seleccionar'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Máximo 25 MB
                </Typography>
                {uploading && (
                  <LinearProgress variant="determinate" value={uploadProgress} sx={{ maxWidth: 300, mx: 'auto', mt: 1 }} />
                )}
              </label>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeUploadDialog} disabled={uploading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleUpload}
            disabled={!pidiendoArchivo || uploading}
          >
            {uploading ? 'Subiendo...' : 'Subir'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ResourceManager;
