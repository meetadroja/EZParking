const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
  try {
    const authHeader = req.header('Authorization');

    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ msg: 'No token, authorization denied' });

    }


    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'fallback_secret'
    );


    req.user = decoded;

    next(); // ✅ important

  } catch (err) {
    console.error("AUTH ERROR:", err.message);
    res.status(401).json({ msg: 'Token is not valid' });
  }
};