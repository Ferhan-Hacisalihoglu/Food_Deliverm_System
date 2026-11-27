import express from 'express';
import cookieParser from 'cookie-parser';
import restaurantRoutes from './routes/resturant.routes';


const app = express();

app.use(express.json());

app.use(cookieParser());
app.use('/api/restaurants', restaurantRoutes);

app.get(`/health`, (req, res) => {
    res.json({status: 'ok'})
});

export default app;