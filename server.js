const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Servir todos los archivos estáticos (HTML, CSS, imágenes) desde la carpeta "public"
app.use(express.static(path.join(__dirname, 'public')));

// Ruta principal para mostrar pago.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'pago.html'));
});

// Si alguna ruta no se encuentra, redirigir al index (opcional)
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'public', 'pago.html'));
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor de pagos escuchando en el puerto ${PORT}`);
});
