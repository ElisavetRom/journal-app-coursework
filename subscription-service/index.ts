import express, { Request, Response } from 'express';
import mongoose from 'mongoose';

const app = express();
app.use(express.json());


mongoose.connect('mongodb://mongodb:27017/journal_db')
  .then(() => console.log('MongoDB подключена (Subscription Service)'))
  .catch(err => console.error('Ошибка БД:', err));


const SubscriptionSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  journalId: { type: String, required: true },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, required: true }
});
const Subscription = mongoose.model('Subscription', SubscriptionSchema);




app.post('/subscriptions', async (req: Request, res: Response) => {
  try {
    const { userId, journalId, endDate } = req.body; 
    const sub = await Subscription.create({ userId, journalId, endDate });
    res.status(201).json(sub);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при создании подписки' });
  }
});


app.get('/subscriptions/:userId', async (req: Request, res: Response) => {
  try {
    const subs = await Subscription.find({ userId: req.params.userId });
    res.json(subs);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при получении' });
  }
});


app.delete('/subscriptions/:id', async (req: Request, res: Response) => {
  try {
    await Subscription.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при удалении' });
  }
});


app.patch('/subscriptions/:id', async (req: Request, res: Response) => {
  try {
    const { endDate } = req.body;
    const updated = await Subscription.findByIdAndUpdate(
      req.params.id, 
      { endDate }, 
      { new: true }
    );
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при обновлении' });
  }
});

app.listen(4002, () => {
  console.log('Subscription Service запущен на http://localhost:4002');
});