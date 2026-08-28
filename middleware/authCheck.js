import jwt from 'jsonwebtoken'

const getBearerToken = (authHeader) => {
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
        return null;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    return token || null;
}

const authCheck = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = getBearerToken(authHeader);
    if (!token) {
        return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }
    try {
        const decode = jwt.verify(token, process.env.SECRETE_KEY);
        req.user = decode;
        next()
    } catch (error) {
        return res.status(403).json({ message: 'Forbidden: Invalid token' });
    }
}

export { authCheck, getBearerToken };
