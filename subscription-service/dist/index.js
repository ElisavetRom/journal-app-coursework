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
    .then(() => console.log('MongoDB подключена (Subscription Service)'))
    .catch(err => console.error('Ошибка БД:', err));
const SubscriptionSchema = new mongoose_1.default.Schema({
    userId: { type: String, required: true },
    journalId: { type: String, required: true },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true }
});
const Subscription = mongoose_1.default.model('Subscription', SubscriptionSchema);
app.post('/subscriptions', async (req, res) => {
    try {
        const { userId, journalId, endDate } = req.body;
        const sub = await Subscription.create({ userId, journalId, endDate });
        res.status(201).json(sub);
    }
    catch (error) {
        res.status(500).json({ error: 'Ошибка при создании подписки' });
    }
});
app.get('/subscriptions/:userId', async (req, res) => {
    try {
        const subs = await Subscription.find({ userId: req.params.userId });
        res.json(subs);
    }
    catch (error) {
        res.status(500).json({ error: 'Ошибка при получении' });
    }
});

app.delete('/subscriptions/:id', async (req, res) => {
    try {
        await Subscription.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true });
    }
    catch (error) {
        res.status(500).json({ error: 'Ошибка при удалении' });
    }
});

app.patch('/subscriptions/:id', async (req, res) => {
    try {
        const { endDate } = req.body;
        const updated = await Subscription.findByIdAndUpdate(req.params.id, { endDate }, { new: true });
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: 'Ошибка при обновлении' });
    }
});
app.listen(4002, () => {
    console.log('Subscription Service запущен на http://localhost:4002');
});
