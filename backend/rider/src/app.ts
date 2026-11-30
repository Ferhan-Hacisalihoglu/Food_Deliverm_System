import express from 'express';
import cookieParser from 'cookie-parser';
import riderRoutes from './routes/rider.routes';


const app = express();

app.use(express.json());

app.use(cookieParser());
app.use('/api/rider', riderRoutes);

app.get(`/health`, (req, res) => {
    res.json({status: 'ok'})
});

export default app;