import express, { Request, Response } from 'express';
import mongoose from 'mongoose';

const app = express();
app.use(express.json());


mongoose.connect('mongodb://mongodb:27017/journal_db')
  .then(() => console.log('MongoDB подключена (Catalog)'))
  .catch(err => console.error('Ошибка БД:', err));


const JournalSchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String },
  description: { type: String }
});
const Journal = mongoose.model('Journal', JournalSchema);


app.post('/journals', async (req: Request, res: Response) => {
  try {
    const journal = await Journal.create(req.body);
    res.status(201).json(journal);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка при создании' });
  }
});


app.get('/journals', async (req: Request, res: Response) => {
  const journals = await Journal.find();
  res.json(journals);
});


app.get('/journals/:id', async (req: Request, res: Response) => {
  try {
    const journal = await Journal.findById(req.params.id);
    if (!journal) return res.status(404).json({ error: 'Не найден' });
    res.json(journal);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка' });
  }
});


app.listen(4001, () => {
  console.log('Catalog Service запущен на http://localhost:4001');
});