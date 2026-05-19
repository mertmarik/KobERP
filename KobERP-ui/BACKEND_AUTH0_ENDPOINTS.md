# Backend API Endpoint'leri - Auth0 Entegrasyonu

Bu dosya, Auth0 entegrasyonu için backend'de implementasyon yapmanız gereken endpoint'leri içerir.

## 🔗 Gerekli Endpoint'ler

### 1. Auth0 Token Doğrulama
**POST** `/api/auth/validate-auth0-token`

```javascript
// Express.js örneği
app.post('/api/auth/validate-auth0-token', async (req, res) => {
  try {
    const { userInfo, auth0User } = req.body;
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Token bulunamadı' });
    }

    // Auth0 token'ını doğrula (jwks kullanarak)
    const decodedToken = await verifyAuth0Token(token);
    
    // Kullanıcıyı veritabanında bul veya oluştur
    let user = await User.findOne({ auth0Id: decodedToken.sub });
    
    if (!user) {
      // Yeni kullanıcı oluştur
      user = new User({
        auth0Id: decodedToken.sub,
        email: userInfo.email,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        role: userInfo.role,
        department: userInfo.department,
        position: userInfo.position,
        picture: userInfo.picture,
        emailVerified: userInfo.emailVerified,
        createdAt: new Date()
      });
      await user.save();
      console.log('✅ Yeni kullanıcı oluşturuldu:', user.email);
    } else {
      // Mevcut kullanıcı bilgilerini güncelle
      user.email = userInfo.email;
      user.firstName = userInfo.firstName;
      user.lastName = userInfo.lastName;
      user.picture = userInfo.picture;
      user.emailVerified = userInfo.emailVerified;
      user.lastLogin = new Date();
      await user.save();
      console.log('✅ Kullanıcı bilgileri güncellendi:', user.email);
    }

    // Kullanıcı yetkilerini kontrol et
    const permissions = await getUserPermissions(user.id);
    
    res.json({
      success: true,
      user: {
        id: user.id,
        auth0Id: user.auth0Id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        department: user.department,
        position: user.position,
        permissions: permissions,
        lastLogin: user.lastLogin
      }
    });
    
  } catch (error) {
    console.error('Token doğrulama hatası:', error);
    res.status(401).json({ 
      error: 'Token doğrulaması başarısız',
      message: error.message 
    });
  }
});
```

### 2. Auth0 Token Doğrulama Fonksiyonu

```javascript
const jwksClient = require('jwks-rsa');
const jwt = require('jsonwebtoken');

const client = jwksClient({
  jwksUri: `https://${process.env.AUTH0_DOMAIN}/.well-known/jwks.json`
});

function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    const signingKey = key.publicKey || key.rsaPublicKey;
    callback(null, signingKey);
  });
}

async function verifyAuth0Token(token) {
  return new Promise((resolve, reject) => {
    jwt.verify(token, getKey, {
      audience: process.env.AUTH0_AUDIENCE,
      issuer: `https://${process.env.AUTH0_DOMAIN}/`,
      algorithms: ['RS256']
    }, (err, decoded) => {
      if (err) {
        reject(err);
      } else {
        resolve(decoded);
      }
    });
  });
}
```

### 3. Kullanıcı Profili Endpoint'i
**GET** `/api/users/:userId`

```javascript
app.get('/api/users/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findOne({ 
      $or: [
        { _id: userId },
        { auth0Id: userId }
      ]
    });
    
    if (!user) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }
    
    res.json({
      id: user.id,
      auth0Id: user.auth0Id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      department: user.department,
      position: user.position,
      picture: user.picture,
      bio: user.bio,
      phone: user.phone,
      location: user.location,
      joinDate: user.createdAt,
      lastLogin: user.lastLogin
    });
    
  } catch (error) {
    console.error('Kullanıcı profil hatası:', error);
    res.status(500).json({ error: 'Profil bilgileri alınamadı' });
  }
});
```

### 4. Kullanıcı Güncelleme
**PUT** `/api/users/:userId`

```javascript
app.put('/api/users/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;
    
    // Güvenlik: Auth0 ID ve email değiştirilemesin
    delete updateData.auth0Id;
    delete updateData.email;
    
    const user = await User.findOneAndUpdate(
      { 
        $or: [
          { _id: userId },
          { auth0Id: userId }
        ]
      },
      { 
        ...updateData,
        updatedAt: new Date()
      },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }
    
    res.json({
      success: true,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        department: user.department,
        position: user.position,
        bio: user.bio,
        phone: user.phone,
        location: user.location
      }
    });
    
  } catch (error) {
    console.error('Kullanıcı güncelleme hatası:', error);
    res.status(500).json({ error: 'Profil güncellenemedi' });
  }
});
```

### 5. Middleware - Token Doğrulama

```javascript
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token gerekli' });
  }

  try {
    const decoded = await verifyAuth0Token(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Geçersiz token' });
  }
}
```

## 🗄️ Veritabanı Şeması

### MongoDB/Mongoose Kullanıcı Şeması:

```javascript
const userSchema = new mongoose.Schema({
  auth0Id: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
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
  bio: String,
  phone: String,
  location: {
    type: String,
    default: 'İstanbul, Türkiye'
  },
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

const User = mongoose.model('User', userSchema);
```

## 📦 Gerekli NPM Paketleri

```bash
npm install jsonwebtoken jwks-rsa dotenv cors express
```

## 🔧 Environment Variables (.env)

```env
# Auth0 Configuration
AUTH0_DOMAIN=your-tenant.auth0.com
AUTH0_AUDIENCE=https://api.koberp.com

# Database
MONGODB_URI=mongodb://localhost:27017/koberp
DATABASE_URL=postgresql://username:password@localhost:5432/koberp

# Server
PORT=8080
NODE_ENV=development
```

## 🧪 Test Endpoint'leri

### Postman/Curl Test:

```bash
# Token doğrulama testi
curl -X POST http://localhost:8080/api/auth/validate-auth0-token \
  -H "Authorization: Bearer YOUR_AUTH0_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "auth0User": {
      "sub": "auth0|123456789",
      "email": "test@example.com",
      "name": "Test User"
    },
    "userInfo": {
      "email": "test@example.com",
      "firstName": "Test",
      "lastName": "User",
      "role": "USER"
    }
  }'
```

## 🚀 Deployment Notları

1. **Production'da HTTPS kullanın**
2. **Rate limiting** ekleyin
3. **Request validation** yapın
4. **Error logging** implementasyonu
5. **Health check endpoint'i** ekleyin
6. **Database indexing** optimize edin

Bu backend implementasyonu ile Auth0 token'larınız backend'e doğrulanacak ve kullanıcı verileri senkronize olacak!