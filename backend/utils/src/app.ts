import express from 'express';
import cors from 'cors';
import uploadRouter from './routes/cloudinary';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api', uploadRouter);

export default app;
