"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const app = (0, express_1.default)();
app.use(express_1.default.json());
mongoose_1.default.connect('mongodb://127.0.0.1:27017/journal_db')
    .then(() => console.log('MongoDB подключена (Catalog)'))
    .catch(err => console.error('Ошибка БД:', err));
const JournalSchema = new mongoose_1.default.Schema({
    title: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String },
    description: { type: String }
});
const Journal = mongoose_1.default.model('Journal', JournalSchema);
app.post('/journals', async (req, res) => {
    try {
        const journal = await Journal.create(req.body);
        res.status(201).json(journal);
    }
    catch (error) {
        res.status(500).json({ error: 'Ошибка при создании' });
    }
});
app.get('/journals', async (req, res) => {
    const journals = await Journal.find();
    res.json(journals);
});
app.get('/journals/:id', async (req, res) => {
    try {
        const journal = await Journal.findById(req.params.id);
        if (!journal)
            return res.status(404).json({ error: 'Не найден' });
        res.json(journal);
    }
    catch (error) {
        res.status(500).json({ error: 'Ошибка' });
    }
});
app.listen(4001, () => {
    console.log('Catalog Service запущен на http://localhost:4001');
});
