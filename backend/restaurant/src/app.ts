import express from 'express';
import cookieParser from 'cookie-parser';
import restaurantRoutes from './routes/restaurant.routes';
import menuItemRoutes from './routes/menuItem.routes';
import addressRoutes from './routes/address.routes';
import cartRoutes from './routes/cart.routes';
import orderRoutes from './routes/order.routes';


const app = express();

app.use(express.json());

app.use(cookieParser());
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/menu-items', menuItemRoutes);
app.use('/api/address', addressRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.get(`/health`, (req, res) => {
    res.json({status: 'ok'})
});

export default app;