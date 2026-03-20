// Middleware de upload de imagens via Cloudinary.
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");
const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = require("../config/env");

// Configura o cliente Cloudinary com as credenciais do ambiente atual.
cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET
});

// Define a pasta, formatos permitidos e transformacao padrao das imagens.
const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "pitstop-produtos",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        format: "webp",
        transformation: [{ width: 1200, height: 1200, crop: "limit", quality: 90, fetch_format: "auto" }]
    }
});

// Middleware final usado nas rotas admin para receber uma unica imagem.
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB máximo
});

module.exports = upload;
