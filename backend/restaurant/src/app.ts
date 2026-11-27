import express from 'express';
import cookieParser from 'cookie-parser';
import restaurantRoutes from './routes/resturant.routes';
import menuItemRoutes from './routes/menuItem.routes';
import addressRoutes from './routes/address.routes';


const app = express();

app.use(express.json());

app.use(cookieParser());
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/menu-items', menuItemRoutes);
app.use('/api/address', addressRoutes);

app.get(`/health`, (req, res) => {
    res.json({status: 'ok'})
});

export default app;