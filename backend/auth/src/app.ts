import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes';
import roleRoutes from './routes/role.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';


const app = express();

app.use(express.json());

app.use(cookieParser());

app.get(`/health`, (req, res) => {
    res.json({status: 'ok'})
});

app.use('/api/auth',authRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

export default app;