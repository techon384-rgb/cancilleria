const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Servir todos los archivos estáticos desde la raíz (donde está este server.js)
app.use(express.static(__dirname));

// Cuando entren a la raíz ( / ), mostrar pago.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'pago.html'));
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor frontend escuchando en el puerto ${PORT}`);
});
