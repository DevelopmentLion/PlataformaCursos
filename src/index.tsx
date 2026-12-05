import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { bootstrapApiData } from './services/bootstrap';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

const renderApp = () => {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
};

// Si hay backend configurado, se hidrata la caché local antes de renderizar
// para que los servicios mantengan sus firmas de lectura síncronas. Si el
// backend tarda demasiado, se renderiza con la caché local disponible.
const bootstrapTimeout = new Promise<void>((resolve) => {
  window.setTimeout(resolve, 8000);
});

Promise.race([bootstrapApiData().then(() => undefined), bootstrapTimeout]).finally(
  renderApp
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
