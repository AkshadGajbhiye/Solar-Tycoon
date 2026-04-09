# 🔒 Solar Tycoon - Security Hardening Guide

## 1. DEPLOYMENT SECURITY

### Change Facilitator Password
**CRITICAL**: Before deploying, change the default password in `game.js`:
```javascript
const CONFIG = {
  FACILITATOR_PASSWORD_HASH: 'YOUR_SECURE_PASSWORD_HERE', // Change this!
};