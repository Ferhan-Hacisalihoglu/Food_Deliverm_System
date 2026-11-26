import { Request, Response } from 'express';
import { loginSchema, registerSchema } from './auth.schema';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { checkPassword, hashPassword } from '../../lib/hash';
import jwt from 'jsonwebtoken';
import { createAccessToken, createRefreshToken, verifyRefreshToken } from '../../lib/token';
const isProd = process.env.NODE_ENV === 'production';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';



const refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};



function getUserRoleId(user: { role?: unknown }): string {
    return user.role == null ? '' : String(user.role);
}


function getGoogleClient() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret) {
        throw new Error('Google client ID and secret both are missing');
    }

    return new OAuth2Client({
        clientId,
        clientSecret,
        redirectUri
    })

}



export async function registerHandler(req: Request, res: Response) {
    try {
        const result = registerSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid data!', error : result.error.flatten()
            })
        }

        const { name, email, password } = result.data;

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email is already in use! Please try with a different email'
            });
        }

        const passwordHash = await hashPassword(password);

        const newlyCreatedUser = await User.create({
            email: normalizedEmail,
            passwordHash,
            name
        })

        return res.status(201).json({
            message : 'User registered',
            user : {
                id : newlyCreatedUser.id,
                email : newlyCreatedUser.email
            }
        })

    } catch (error) {
        console.log(error)

        return res.status(500).json({ message : 'Internal server error' })
    }
}



export async function loginHandler(req: Request, res: Response) {
    try {
        const result = loginSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid data!', error : result.error.flatten()
            })
        }

        const { email, password } = result.data;

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        const ok = await checkPassword(password, user.passwordHash);

        if (!ok) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        if (user.isBanned) {
            return res.status(403).json({ message: 'Account is banned' });
        }

        const roleId = getUserRoleId(user);
        const newAccessToken = createAccessToken(user.id, roleId);

        const newRefreshToken = createRefreshToken(user.id, roleId);

        const isProd = process.env.NODE_ENV;

        res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);

        return res.status(200).json({ 
            message: 'Login successful done', 
            accessToken: newAccessToken,
            user : {
                id: user.id,
                email: user.email,
                role: user.role ,
            } 
        });

    } catch (error) {
        console.log(error)

        return res.status(500).json({ message : 'Internal server error' })
    }
}



export async function refreshHandler(req: Request, res: Response) {
    try {
        const token = req.cookies?.refreshToken as string | undefined;

        if (!token) {
            return res.status(401).json({message : 'Refresh token missing'})
        }

        const payload = verifyRefreshToken(token);

        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({message : 'User not found'})
        }

        if (user.isBanned) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(403).json({ message: 'Account is banned' });
        }

        const roleId = getUserRoleId(user);
        const newAccessToken = createAccessToken(user.id, roleId);

        const newRefreshToken = createRefreshToken(user.id, roleId);

        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60  * 1000
        })

        return res.status(200).json({ 
            message: 'Tokens refreshed successfully', 
            accessToken : newAccessToken,
            user : {
                id: user.id,
                email: user.email,
                role: user.role ,
            } 
        });

    } catch (error) {
        console.log(error)

        return res.status(500).json({ message : 'Internal server error' })
    }
}



export async function logoutHandler(req: Request, res: Response) {
    res.clearCookie("refreshToken", {path: "/"});

    return res.status(200).json({message : 'Logged out'})
}

export async function forgetPasswordHandler(req: Request, res: Response) {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(404).json({ message: 'If an account with this email exists, we will send you a reset link' });
        }

        const rawToken = crypto.randomBytes(32).toString('hex');

        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);

        await user.save();

        const resetUrl = `${process.env.APP_URL}/auth/reset-password?token=${rawToken}`;

        return res.status(200).json({ message: 'If an account with this email exists, we will send you a reset link', resetUrl });

    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}



export async function resetPasswordHandler(req: Request, res: Response) {
    try {
        const { token, password } = req.body as {token?: string, password?: string};

        if (!token ) {
            return res.status(400).json({ message: 'Reset token is missing' });
        }

        if (!password || password.length < 6) {
            return res.status(400).json({ message: 'Password must be atleast 6 char long' });
        }

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

        const user = await User.findOne({ resetPasswordToken: tokenHash, resetPasswordExpires: { $gt: new Date() } });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }

        const newPasswordHash = await hashPassword(password);

        if (newPasswordHash === user.passwordHash) {
            return res.status(400).json({ message: 'New password cannot be same as old password' });
        }

        user.passwordHash = newPasswordHash;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        return res.status(200).json({ message: 'Password reset successful' });

    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}



export async function googleAuthStartHandler(req: Request, res: Response) {
    try {

        const client = getGoogleClient();

        const url = client.generateAuthUrl({
            access_type: 'offline',
            prompt: 'consent',
            scope: ['openid', 'email', 'profile' ],
        });

        return res.redirect(url);

    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}



export async function googleAuthCallbackHandler(req: Request, res: Response) {
    try {
        const code = req.query.code as string | undefined;

        if (!code) {
            return res.status(400).json({ message: 'Missing code in callback' });
        }

        const client = getGoogleClient();

        const { tokens } = await client.getToken(code);

        if (!tokens.id_token) {
            return res.status(400).json({ message: 'Missing id_token in Google response' });
        }

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        const email = payload?.email;
        
        if (!email) {
            return res.status(400).json({ message: 'No google id_token is present' });
        }

        const normalizedEmail = email.toLowerCase().trim();

        let user = await User.findOne({ email: normalizedEmail });

        if (!user) {

            const randomPassword = crypto.randomBytes(16).toString('hex');
            const passwordHash = await hashPassword(randomPassword);
            let defaultRole = await Role.findOne({ name: 'user' });

            if (!defaultRole) {
                defaultRole = await Role.create({
                    name: 'user',
                    permissions: [],
                    isSystem: false,
                });
            }

            user = await User.create({
                email: normalizedEmail,
                passwordHash,
                role: defaultRole._id,
            })

        } 

        if (user.isBanned) {
            return res.status(403).json({ message: 'Account is banned' });
        }

        const roleId = getUserRoleId(user);

        const accessToken = createAccessToken(user.id, roleId);

        const refreshToken = createRefreshToken(user.id, roleId);

        const isProd = process.env.NODE_ENV;

        res.cookie("refreshToken", refreshToken, refreshCookieOptions);

        return res.status(200).json({
            message: 'Google login successful', 
            accessToken: accessToken,
            user : {
                id: user.id,
                email: user.email,
                role: user.role ,
            }
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
