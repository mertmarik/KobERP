# Backend Auth0 Token Validation Endpoint

## Endpoint: GET /auth/validate

### Description
Auth0 JWT token'ını doğrular ve kullanıcı bilgilerini döner.

### Request
```http
GET /auth/validate HTTP/1.1
Host: localhost:8080
Authorization: Bearer {AUTH0_JWT_TOKEN}
Content-Type: application/json
```

### Headers
- `Authorization`: Bearer token (Auth0 JWT)
- `Content-Type`: application/json

### Response (200 OK)
```json
{
  "additionalProp1": {},
  "additionalProp2": {},
  "additionalProp3": {}
}
```

---

## Backend Implementation Examples

### Express.js + MongoDB Example

```javascript
const express = require('express');
const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

const router = express.Router();

// JWKS Client Setup
const client = jwksClient({
  jwksUri: `https://${process.env.AUTH0_DOMAIN}/.well-known/jwks.json`,
  cache: true,
  rateLimit: true
});

// Get signing key
function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      return callback(err);
    }
    const signingKey = key.publicKey || key.rsaPublicKey;
    callback(null, signingKey);
  });
}

// Verify Auth0 Token Middleware
const verifyAuth0Token = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token gerekli' });
  }

  const token = authHeader.split(' ')[1];

  jwt.verify(token, getKey, {
    audience: process.env.AUTH0_AUDIENCE,
    issuer: `https://${process.env.AUTH0_DOMAIN}/`,
    algorithms: ['RS256']
  }, (err, decoded) => {
    if (err) {
      console.error('Token doğrulama hatası:', err);
      return res.status(401).json({ 
        error: 'Geçersiz token',
        message: err.message 
      });
    }

    req.user = decoded;
    next();
  });
};

// GET /auth/validate endpoint
router.get('/auth/validate', verifyAuth0Token, async (req, res) => {
  try {
    const auth0User = req.user;

    // Kullanıcıyı veritabanından bul veya oluştur
    let user = await User.findOne({ auth0Id: auth0User.sub });

    if (!user) {
      // Yeni kullanıcı oluştur
      user = new User({
        auth0Id: auth0User.sub,
        email: auth0User.email || auth0User['https://koberp.com/email'],
        firstName: auth0User.given_name || 'Kullanıcı',
        lastName: auth0User.family_name || '',
        role: auth0User['https://koberp.com/roles']?.[0] || 'USER',
        department: auth0User['https://koberp.com/department'] || 'Genel',
        position: auth0User['https://koberp.com/position'] || 'Kullanıcı',
        emailVerified: auth0User.email_verified || false,
        picture: auth0User.picture,
        createdAt: new Date(),
        lastLogin: new Date()
      });
      
      await user.save();
      console.log('✅ Yeni kullanıcı oluşturuldu:', user.email);
    } else {
      // Son giriş zamanını güncelle
      user.lastLogin = new Date();
      await user.save();
      console.log('✅ Kullanıcı doğrulandı:', user.email);
    }

    // Response - Backend'den ek veriler dönebilir
    res.status(200).json({
      userId: user._id,
      dbId: user._id,
      role: user.role,
      department: user.department,
      position: user.position,
      permissions: await getUserPermissions(user._id),
      lastLogin: user.lastLogin,
      metadata: {
        isNewUser: !user.lastLogin,
        accountStatus: user.isActive ? 'active' : 'inactive'
      }
    });

  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ 
      error: 'Token doğrulama hatası',
      message: error.message 
    });
  }
});

// Helper function - Kullanıcı yetkilerini getir
async function getUserPermissions(userId) {
  // Database'den kullanıcı yetkilerini getir
  const permissions = await Permission.find({ userId });
  return permissions.map(p => p.name);
}

module.exports = router;
```

### Environment Variables (.env)

```env
# Auth0 Configuration
AUTH0_DOMAIN=dev-0fctiydjurknv8h4.us.auth0.com
AUTH0_AUDIENCE=https://koberp

# Database
MONGODB_URI=mongodb://localhost:27017/koberp

# Server
PORT=8080
NODE_ENV=development
```

### Required NPM Packages

```bash
npm install express jsonwebtoken jwks-rsa mongoose cors dotenv
```

### User Model (MongoDB/Mongoose)

```javascript
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  auth0Id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  firstName: String,
  lastName: String,
  role: {
    type: String,
    enum: ['USER', 'ADMIN', 'MANAGER', 'FINANCE', 'HR'],
    default: 'USER'
  },
  department: {
    type: String,
    default: 'Genel'
  },
  position: {
    type: String,
    default: 'Kullanıcı'
  },
  picture: String,
  emailVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);
```

---

## Frontend Integration (Already Done! ✅)

Frontend'de `AuthContext.jsx` zaten `/auth/validate` endpoint'ine istek atıyor:

```javascript
const validateTokenWithBackend = async (token) => {
  const response = await fetch(`${VITE_API_BASE_URL}/auth/validate`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (response.ok) {
    const validationData = await response.json();
    // Backend'den gelen verileri user state'ine ekle
  }
};
```

---

## Test Etme

### Curl ile test:

```bash
curl -X GET http://localhost:8080/api/auth/validate \
  -H "Authorization: Bearer YOUR_AUTH0_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

### Expected Response:

```json
{
  "userId": "67890",
  "dbId": "67890",
  "role": "USER",
  "department": "IT",
  "position": "Developer",
  "permissions": ["read", "write"],
  "lastLogin": "2025-11-08T10:30:00.000Z",
  "metadata": {
    "isNewUser": false,
    "accountStatus": "active"
  }
}
```

---

## Flow Diagram

```
1. User logs in → Auth0 Universal Login
2. Auth0 returns JWT token → Frontend
3. Frontend stores token → localStorage
4. Frontend sends token to backend → GET /auth/validate
5. Backend verifies JWT with Auth0 JWKS
6. Backend finds/creates user in database
7. Backend returns user data + permissions
8. Frontend merges backend data with Auth0 user
9. User state updated with backendSynced: true
```

Backend'iniz hazır olduğunda bu endpoint çalışacak! 🚀
