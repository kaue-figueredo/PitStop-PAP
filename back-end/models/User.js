// Model de utilizador/cliente.
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema({
    nome: String,
    email: { type: String, unique: true, trim: true, lowercase: true },
    password: String,
    telefone: String,
    emailVerificado: { type: Boolean, default: false },
    emailVerificadoEm: Date,
    emailVerificacaoTokenHash: String,
    emailVerificacaoExpiraEm: Date,
    resetPasswordTokenHash: String,
    resetPasswordExpiraEm: Date,
    role: {
        type: String,
        enum: ["cliente", "admin"],
        default: "cliente"
    },
    dataRegisto: { type: Date, default: Date.now }
});

// Antes de guardar, encripta password caso tenha sido alterada.
UserSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Metodo util para validar password no login.
UserSchema.methods.validarPassword = function (password) {
    return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model("User", UserSchema);
