# LaRevela - Website On-Chain Verification Platform
![alt text](image-1.png)
![alt text](image-2.png)
## 📋 Technical Test Submission

This project fulfills the requirements for API Integration & Blockchain Smart Contract technical test.

### Core Features
- 🌐 **Wallet as Identity**: Ethereum address-based authentication
- 🔗 **On-chain Verification**: Website ownership recorded on blockchain
- ⚡ **State Synchronization**: Automatic sync after successful on-chain transactions
- 🎨 **Modern UI**: Built with Wagmi, Viem, and Tailwind CSS
- 🧪 **Testing**: Unit tests (Jest) + E2E tests (Playwright)
- 🔔 **Toast Notifications**: User-friendly error and success messages

---

## Part 1: API Integration

### API Client Implementation

**Type Generation**: Uses Orval to auto-generate TypeScript types from OpenAPI spec.

```bash
npm run generate:api
```

**Manual API Client** (`src/api/website.ts`):
- ✅ Complete TypeScript type definitions (aligned with OpenAPI spec)
- ✅ Request/Response interceptors (Session Cookie + CSRF Token)
- ✅ Error handling (401, 403, network errors, etc.)
- ✅ Configurable API base URL (environment variables)

**Implemented API Endpoints**:
1. **GET** `/api/v1/websites` - Retrieve website list
2. **POST** `/api/v1/websites` - Create new website
3. **PUT** `/api/v1/websites/{id}` - Update website (full update)
4. **PATCH** `/api/v1/websites/{id}` - Partial update website
5. **DELETE** `/api/v1/websites/{id}` - Delete website
6. **POST** `/api/v1/websites/{id}/sync-verify` - Sync on-chain verification status

**Authentication**:
- Email + password authentication
- Session Cookie (`withCredentials: true`)
- CSRF Token protection (automatically read from cookies)

### Environment Configuration

Create `.env` file (refer to `.env.example`):

```env
# API Configuration
VITE_API_BASE_URL=http://localhost:3000

# Blockchain Configuration
VITE_CONTRACT_ADDRESS=0xYourContractAddressHere
VITE_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID
VITE_CHAIN_ID=11155111
```

### Postman Testing

1. Use `openapi.json` in the project root as the API specification
2. Import OpenAPI spec to Postman:
   - File → Import → Select `openapi.json`
   - Generates complete API collection
3. Test key endpoints:
   - `POST /api/v1/auth/login` - Login
   - `GET /api/v1/websites` - Get list
   - `POST /api/v1/websites` - Create website
   - `PUT /api/v1/websites/{id}` - Update website
   - `DELETE /api/v1/websites/{id}` - Delete website

---

## Part 2: Blockchain Smart Contract Integration

### Smart Contract Information

**Contract Address**: `0x06D31c53B3E96c2502A37ca4A14b2CBbdf27e957` (Sepolia Testnet)
- Configured in `.env` file via `VITE_CONTRACT_ADDRESS`
- Local Development (Anvil): `0x5FbDB2315678afecb367f032d93F642f64180aa3`
![alt text](image.png)
**Chain ID**: 11155111 (Sepolia Testnet)
- Local Development (Anvil): 31337

**Contract ABI**: `src/lib/contracts.ts`

### Implemented Contract Functions

**Read Operations**:
- `isVerified(bytes32 domainHash)` - Check if domain is verified
- Uses Wagmi's `useReadContract` hook
- Results displayed directly in UI

**Write Operations**:
- `verifyWebsite(bytes32 domainHash)` - Verify website ownership
- Pays verification fee (0.01 ETH)
- Uses Wagmi's `useWriteContract` hook
- Complete state machine feedback:
  - SIGNING → CONFIRMING → SYNCING → SUCCESS/ERROR

### Wallet Connection

**Supported Wallets**:
- MetaMask (via injected connector)
- Any EIP-1193 compatible wallet

**Connection Status Display**:
- Connected: Shows wallet address (short format) and current network
- Disconnected: Shows "Connect Wallet" button

**Network Detection**:
- Automatically detects current network
- Prompts user to switch if not on Sepolia
- Displays current Chain ID

### Testing Blockchain Features

**Prerequisites**:
1. Install MetaMask browser extension
2. Add Sepolia testnet to MetaMask:
   - Network Name: Sepolia Testnet
   - RPC URL: https://sepolia.infura.io/v3/YOUR_PROJECT_ID
   - Chain ID: 11155111
   - Currency: ETH
3. Get test ETH from Sepolia Faucet:
   - https://sepoliafaucet.com/
   - https://faucets.chain.link/sepolia

**Testing Steps**:
1. Start dev server: `npm run dev`
2. Connect wallet: Click "Connect Wallet" button
3. Verify network: Check displayed network is "Sepolia Testnet"
4. Verify website:
   - Select a website with "Pending" status
   - Click "Start Verification" button
   - Confirm transaction in wallet
   - Observe state flow: SIGNING → CONFIRMING → SYNCING → SUCCESS

---

## Testing

### Unit Tests (Jest + React Testing Library)

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

**Test Files**:
- `src/__tests__/domain-hash.test.ts` - Domain hash calculation tests
- `src/__tests__/toast.test.tsx` - Toast component tests
- Add more tests in `src/__tests__/` directory

### E2E Tests (Playwright)

```bash
# Run E2E tests
npm run test:e2e

# Run with UI mode
npm run test:e2e:ui

# Run with headed browser
npm run test:e2e:headed
```

**Test Files**:
- `e2e/app.spec.ts` - Application E2E tests (homepage, wallet status)
- `e2e/dashboard.spec.ts` - Dashboard page tests (verification status, network info, domain hashes)
- Add more tests in `e2e/` directory

---

## Project Structure

```
LaRevela-app/
├── src/
│   ├── api/              # API Integration Layer
│   │   ├── axios.ts      # Axios Config & Interceptors
│   │   ├── website.ts    # Manual Website API Implementation
│   │   └── generated/    # Auto-generated API from OpenAPI (Orval)
│   │       ├── api.ts    # Generated API client
│   │       └── models/   # Generated TypeScript types
│   ├── __tests__/        # Unit Tests
│   │   ├── domain-hash.test.ts
│   │   └── toast.test.tsx
│   ├── components/       # UI Components
│   │   └── Toast.tsx     # Toast Notification Component
│   ├── contracts/        # Smart Contracts
│   │   └── LaRevelaVerifier.sol
│   ├── hooks/            # Custom Hooks
│   │   ├── useAuth.ts    # Authentication Logic
│   │   └── useVerify.ts  # Verification Logic
│   ├── lib/              # Library Configuration
│   │   ├── contracts.ts  # Contract ABI & Address
│   │   ├── wagmi.ts      # Wagmi Configuration
│   │   └── format.ts     # Formatting Utilities
│   ├── pages/            # Page Components
│   │   └── Dashboard-v2.tsx
│   ├── providers/        # Context Providers
│   │   └── Web3Provider.tsx
│   ├── App.tsx           # Route Configuration
│   └── main.tsx          # Entry Point
├── __tests__/            # Unit Tests
│   └── Toast.test.tsx
├── e2e/                  # E2E Tests
│   ├── app.spec.ts       # App-level E2E tests
│   └── dashboard.spec.ts # Dashboard E2E tests
├── docs/                 # API Documentation
├── openapi.json          # Swagger/OpenAPI Specification
├── orval.config.ts       # Orval Codegen Configuration
├── jest.config.js        # Jest Configuration
├── playwright.config.ts  # Playwright Configuration
├── .env.example          # Environment Variables Example
└── README.md             # This Document
```

---

## Quick Start

### 1. Requirements

- Node.js >= 18
- npm >= 9
- Browser wallet (e.g., MetaMask)
- Sepolia testnet ETH (for verification fees)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` file with correct configuration.

### 4. Generate API Types (Optional)

```bash
npm run generate:api
```

### 5. Start Development Server

```bash
npm run dev
```

Visit http://localhost:5173

---

## Design Decisions

### API Client Choice

**Choice**: Orval for auto-generation + manual implementation

**Reasons**:
- Orval generates types automatically from OpenAPI spec
- Manual implementation offers more flexibility
- Complete TypeScript type definitions
- Easy to add custom logic (e.g., CSRF Token handling)

### State Management

**Choice**: TanStack Query + React Hooks

**Reasons**:
- TanStack Query provides excellent server state management
- Automatic caching, background updates, retry mechanisms
- Perfectly complements Wagmi's hook pattern

### Web3 Tech Stack

**Choice**: Wagmi + Viem

**Reasons**:
- Wagmi provides React Hooks for Ethereum
- Viem is lightweight, type-safe, and performant
- More modern API design compared to ethers.js

### Toast Notification System

**Choice**: Custom Context-based Toast Provider

**Reasons**:
- No external dependencies
- Fully customizable
- Supports success, error, warning, info types
- Auto-removal and manual dismissal

### Blockchain-First Principle

**Design Decision**: Verification status always read from blockchain

**Reasons**:
- Blockchain is immutable source of truth
- Frontend displays real status
- Status persists after page refresh

---

## Improvement Plans

### Completed in This Iteration
- ✅ OpenAPI codegen (Orval)
- ✅ PUT/PATCH operations
- ✅ Toast notification component
- ✅ Unit testing (Jest + RTL)
- ✅ E2E testing (Playwright)

### Future Enhancements
- More comprehensive unit test coverage
- Better error boundaries
- Request retry and cancellation
- Offline support
- Support more wallets (WalletConnect, etc.)

---

## Acceptance Criteria Checklist

### Part 1: API Integration
- [x] API base URL and auth configurable
- [x] Types match Swagger specification (auto-generated)
- [x] User-friendly error messages (Toast notifications)
- [x] README includes Postman usage instructions
- [x] PUT/PATCH operations implemented

### Part 2: Blockchain
- [x] Users can connect/disconnect wallet
- [x] At least one contract read operation
- [x] At least one contract write operation with status feedback
- [x] README includes Chain ID and contract address

### Testing
- [x] Unit tests configured (Jest + React Testing Library)
- [x] E2E tests configured (Playwright)
- [x] Test scripts added to package.json

---

## License

MIT

---

**Note**: This project is a technical test submission demonstrating best practices for API integration, blockchain smart contract interaction, and testing.
