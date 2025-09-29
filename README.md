# Algorand Cross-Border Remittance App

A modern, secure, and user-friendly cross-border remittance application built with React, Node.js, PostgreSQL, and Algorand blockchain technology. Features a beautiful neumorphic design and modular payment provider architecture.

## 🌟 Features

### Frontend (Neumorphic Design)
- **Beautiful UI**: Soft, embossed surfaces with subtle shadows
- **Algorand-inspired**: Teal color palette with modern aesthetics
- **Responsive**: Mobile-first design that works on all devices
- **Dark Mode**: Seamless theme switching with neumorphic adaptation
- **Real-time Updates**: Live transaction status and exchange rates

### Core Functionality
- **User Authentication**: Secure JWT-based auth with KYC verification
- **Wallet Management**: Algorand ASA token wallets for each user
- **Fiat On/Off Ramps**: Deposit and withdraw via Yellow Card API
- **Exchange Rates**: Live FX rates with currency calculator
- **Transaction History**: Detailed transaction tracking and receipts
- **Contact Management**: Save and manage recipient contacts

### Backend Architecture
- **Modular Design**: Adapter pattern for multiple payment providers
- **Algorand Integration**: ASA token minting/burning for transparency
- **Webhook Handling**: Real-time transaction status updates
- **Database**: PostgreSQL with comprehensive schema
- **Security**: Rate limiting, input validation, and secure headers

## 🏗️ Architecture

```
project-root/
├── frontend/                 # React frontend with neumorphic UI
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Application screens
│   │   ├── contexts/       # React contexts (Auth, Theme)
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API service layer
│   │   └── types/          # TypeScript type definitions
│   └── public/
├── backend/                 # Node.js/Express backend
│   ├── adapters/           # Payment provider adapters
│   │   ├── yellowcard.js   # Yellow Card API integration
│   │   └── providerRouter.js # Provider routing logic
│   ├── routes/             # API route handlers
│   ├── services/           # Business logic services
│   │   ├── algorandService.js # Algorand blockchain integration
│   │   ├── webhookHandler.js  # Webhook processing
│   │   └── logger.js       # Logging service
│   ├── config/             # Configuration files
│   └── db/                 # Database schema and migrations
└── infra/                  # Infrastructure and deployment
    └── docker-compose.yml  # Docker development environment
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Docker (optional, for containerized development)

### Environment Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd algorand-remittance-app
```

2. **Backend Setup**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
```

3. **Frontend Setup**
```bash
cd ../
npm install
```

4. **Database Setup**
```bash
# Create PostgreSQL database
createdb algorand_remittance

# Run schema
psql algorand_remittance < backend/db/schema.sql
```

### Development

**Option 1: Local Development**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
npm run dev
```

**Option 2: Docker Development**
```bash
cd infra
docker-compose up -d
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Database: localhost:5432

## 🔧 Configuration

### Environment Variables

**Backend (.env)**
```env
# Server
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=algorand_remittance
DB_USER=postgres
DB_PASSWORD=password

# Yellow Card API
YELLOWCARD_API_KEY=your-api-key
YELLOWCARD_SECRET_KEY=your-secret-key

# Algorand
ALGORAND_SERVER=https://testnet-api.algonode.cloud
USDC_ASA_ID=10458941
TREASURY_MNEMONIC=your-treasury-mnemonic

# JWT
JWT_SECRET=your-super-secret-key
```

**Frontend (.env)**
```env
REACT_APP_API_URL=http://localhost:3001/api
```

## 🔌 API Integration

### Yellow Card Integration

The app uses Yellow Card as the primary fiat payment provider through a modular adapter system:

```javascript
// Initiate deposit
POST /api/deposit
{
  "amount": 100,
  "currency": "USD",
  "paymentMethod": "bank_transfer",
  "customer": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890"
  }
}

// Check deposit status
GET /api/deposit/:id

// Initiate payout
POST /api/payout
{
  "amount": 100,
  "currency": "NGN",
  "paymentMethod": "bank_transfer",
  "recipient": {
    "name": "Jane Doe",
    "accountNumber": "1234567890",
    "bankCode": "044"
  }
}
```

### Algorand Integration

- **ASA Tokens**: USDC equivalent tokens minted/burned based on fiat flows
- **Transparency**: All transactions recorded on Algorand for audit trail
- **Wallet Management**: Each user gets an Algorand wallet for token storage

## 🎨 Design System

### Neumorphic Components
- **NeuCard**: Embossed card component with soft shadows
- **NeuButton**: Interactive buttons with press animations
- **NeuInput**: Form inputs with inset shadows

### Color Palette
- **Primary**: Algorand Teal (#00A78E)
- **Neutral**: Grays for backgrounds and text
- **Semantic**: Success, warning, and error colors

### Typography
- **Font**: Inter for clean, modern readability
- **Weights**: 400 (regular), 600 (semibold), 700 (bold)
- **Scale**: Consistent sizing from 12px to 32px

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Comprehensive request validation
- **Rate Limiting**: API rate limiting to prevent abuse
- **Webhook Verification**: Cryptographic webhook signature validation
- **SQL Injection Protection**: Parameterized queries
- **CORS Configuration**: Proper cross-origin resource sharing

## 📱 Mobile Experience

- **Progressive Web App**: Installable on mobile devices
- **Touch Optimized**: Large touch targets and smooth interactions
- **Responsive Design**: Adapts to all screen sizes
- **Offline Support**: Basic offline functionality (future enhancement)

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
npm test
```

## 🚀 Deployment

### Production Build
```bash
# Frontend
npm run build

# Backend
cd backend
npm run build
```

### Docker Production
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@algopay.com or join our Slack channel.

## 🙏 Acknowledgments

- **Algorand Foundation** for blockchain infrastructure
- **Yellow Card** for fiat payment rails
- **React Community** for amazing frontend tools
- **Node.js Community** for backend ecosystem